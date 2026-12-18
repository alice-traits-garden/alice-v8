/* ALICE · one origin for the app and the API.
   - the model key comes from the environment; with no key the app runs local
   - teacher, parent and admin sit behind one shared passcode (ALICE_PASSCODE);
     with no passcode they stay locked instead of falling open
   - the child surface only ever reads the profile bound to its own cookie
   - state lives in the process and mirrors to disk atomically, so a host that
     wipes the disk does not break a running session
*/

import { createServer } from 'node:http';
import { readFile, writeFile, rename, mkdir, stat } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { extname, join, normalize } from 'node:path';

const ROOT = process.env.ALICE_ROOT || process.cwd();
const DATA = process.env.ALICE_DATA || join(ROOT, 'data');
const KEY = process.env.ALICE_MODEL_KEY || process.env.GEMINI_API_KEY || '';
const PASSCODE = process.env.ALICE_PASSCODE || '';
const PORT = Number(process.env.PORT || 8100);
const MODE = KEY ? 'live' : 'local';

const PROFILE = join(DATA, 'profile.json');
const EVENTS = join(DATA, 'safety.jsonl');
const PASS_TOKEN = PASSCODE ? createHash('sha256').update('alice:' + PASSCODE).digest('hex') : '';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.vrm': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };

const GATED = new Set(['/teacher.html', '/parent.html', '/admin.html']);

/* ---------------- state: memory first, disk as a mirror ---------------- */
const STATE = { profile: null, events: [], loaded: false };

async function rehydrate(){
  try { STATE.profile = JSON.parse(await readFile(PROFILE, 'utf8')); } catch (e){ STATE.profile = null; }
  try {
    const raw = await readFile(EVENTS, 'utf8');
    STATE.events = raw.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e){ return null; } }).filter(Boolean);
  } catch (e){ STATE.events = []; }
  STATE.loaded = true;
}

async function atomicWrite(file, text){
  await mkdir(DATA, { recursive: true });
  const tmp = file + '.tmp-' + process.pid + '-' + randomBytes(4).toString('hex');
  await writeFile(tmp, text);
  await rename(tmp, file);          /* rename is atomic: never a half-written file */
}

async function persist(){
  try { await atomicWrite(PROFILE, JSON.stringify(STATE.profile || {}, null, 2)); }
  catch (e){ /* the host may have wiped the directory; memory still holds the truth */ }
  try { await atomicWrite(EVENTS, STATE.events.map(e => JSON.stringify(e)).join('\n') + (STATE.events.length ? '\n' : '')); }
  catch (e){}
}

/* if the disk was wiped under us, put it back from memory */
async function heal(){
  try { await stat(PROFILE); } catch (e){ if (STATE.profile) await persist(); }
}

/* ---------------- helpers ---------------- */
function cookies(req){
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}
const isStaff = req => !!PASS_TOKEN && cookies(req).alice_pass === PASS_TOKEN;
const childId = req => cookies(req).alice_child || '';
function ownsChild(req){
  const id = childId(req);
  return !!id && !!STATE.profile && STATE.profile.device_id === id;
}
const canSeeChild = req => isStaff(req) || ownsChild(req);

function json(res, code, obj){
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
async function body(req, limit = 512 * 1024){
  const chunks = []; let size = 0;
  for await (const c of req){ size += c.length; if (size > limit) throw new Error('too large'); chunks.push(c); }
  return Buffer.concat(chunks).toString('utf8');
}

const LOGIN_PAGE = (locked) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>أليس · دخول</title>
<style>body{margin:0;background:#F5F1E8;color:#14160F;font-family:Georgia,'Noto Naskh Arabic',serif;
display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px}
.b{max-width:380px;width:100%}h1{font-size:26px;font-weight:400;margin:0 0 10px}
p{color:#3A3E33;font-size:15px;line-height:1.6;margin:0 0 18px}
input{width:100%;border:0;border-bottom:1px solid rgba(20,22,15,.2);background:transparent;font:inherit;
font-size:19px;padding:10px 0;color:#14160F}input:focus{outline:none;border-color:#1B6A44}
button{margin-top:22px;width:100%;border:1px solid #14160F;background:#14160F;color:#F5F1E8;
font:inherit;font-size:15px;padding:14px 18px;border-radius:2px;cursor:pointer}
.m{font-size:13px;color:#9A5C2B;margin-top:14px;min-height:18px}
.e{font-family:ui-monospace,monospace;font-size:9px;letter-spacing:.24em;color:#9A9C90;text-transform:uppercase}</style>
</head><body><div class="b"><span class="e">ALICE · ${locked ? 'مقفولة' : 'دخول'}</span>
<h1>${locked ? 'الشاشة دي مقفولة.' : 'الشاشة دي للمدرسين وأولياء الأمور.'}</h1>
<p>${locked
  ? 'مفيش كود دخول متظبط على السيرفر، فالشاشات دي بتفضل مقفولة. لازم ALICE_PASSCODE يتحدد قبل التشغيل.'
  : 'اكتب كود الدخول اللي المدرسة بتستخدمه.'}</p>
${locked ? '' : '<input id="p" type="password" autocomplete="current-password" placeholder="كود الدخول"><button id="go">دخول</button><div class="m" id="m"></div>'}
</div>${locked ? '' : `<script>
document.getElementById('go').onclick = async () => {
  const m = document.getElementById('m');
  const r = await fetch('/api/login', { method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ passcode: document.getElementById('p').value }) });
  if (r.ok) location.reload(); else m.textContent = 'الكود مش صح.';
};
document.getElementById('p').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('go').click(); });
</script>`}</body></html>`;

/* ---------------- the server ---------------- */
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  try {
    if (!STATE.loaded) await rehydrate();

    if (p === '/api/mode') return json(res, 200, { mode: MODE, has_key: !!KEY, gated: !!PASSCODE });

    if (p === '/api/login' && req.method === 'POST'){
      if (!PASSCODE) return json(res, 403, { ok: false, error: 'no passcode configured' });
      let b = {}; try { b = JSON.parse(await body(req)); } catch (e){}
      if (String(b.passcode || '') !== PASSCODE) return json(res, 401, { ok: false });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': 'alice_pass=' + PASS_TOKEN + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200' });
      return res.end('{"ok":true}');
    }

    if (p === '/api/logout'){
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': 'alice_pass=; Path=/; HttpOnly; Max-Age=0' });
      return res.end('{"ok":true}');
    }

    if (p === '/api/session') return json(res, 200, { staff: isStaff(req), child: ownsChild(req), gated: !!PASSCODE });

    if (p === '/api/state'){
      await heal();
      const show = canSeeChild(req);
      return json(res, 200, {
        mode: MODE, has_key: !!KEY,
        child: show ? STATE.profile : null,
        events: isStaff(req) ? STATE.events.slice(-50) : []
      });
    }

    /* the child's own session: binds this browser to the profile */
    if (p === '/api/child/start' && req.method === 'POST'){
      let b = {}; try { b = JSON.parse(await body(req)); } catch (e){}
      let id = childId(req);
      const setCookie = [];
      if (!id){ id = randomBytes(12).toString('hex'); setCookie.push('alice_child=' + id + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000'); }
      if (!STATE.profile) STATE.profile = {};
      if (!STATE.profile.device_id) STATE.profile.device_id = id;
      if (b.name) STATE.profile.name = String(b.name).slice(0, 60);
      const mine = STATE.profile.device_id === id;
      if (mine) await persist();
      const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
      if (setCookie.length) headers['Set-Cookie'] = setCookie;
      res.writeHead(200, headers);
      return res.end(JSON.stringify({ ok: true, child: mine ? STATE.profile : null }));
    }

    if (p === '/api/profile' && req.method === 'POST'){
      if (!canSeeChild(req)) return json(res, 403, { ok: false, error: 'not your child' });
      let patch = {}; try { patch = JSON.parse(await body(req)); } catch (e){}
      if (!patch || typeof patch !== 'object') return json(res, 400, { ok: false });
      STATE.profile = Object.assign({}, STATE.profile || {}, patch, { updated_at: new Date().toISOString() });
      if (!STATE.profile.device_id && childId(req)) STATE.profile.device_id = childId(req);
      await persist();
      return json(res, 200, { ok: true, saved_at: STATE.profile.updated_at });
    }

    if (p === '/api/safety' && req.method === 'POST'){
      if (!canSeeChild(req)) return json(res, 403, { ok: false, error: 'not your child' });
      let ev = {}; try { ev = JSON.parse(await body(req)); } catch (e){}
      STATE.events.push(Object.assign({}, ev, { at: new Date().toISOString() }));
      if (STATE.profile) STATE.profile.locked = true;
      await persist();
      return json(res, 200, { ok: true });
    }

    if (p === '/api/research' && req.method === 'POST'){
      let payload = {}; try { payload = JSON.parse(await body(req)); } catch (e){}
      if (!KEY) return json(res, 200, { mode: 'local', sources: 'builtin',
        note: 'لا يوجد مفتاح على السيرفر، فالبحث مبني على قراءة ثابتة للمصادر الخمسة.' });
      try {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + KEY, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: String(payload.prompt || '') }] }] })
        });
        const data = await r.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return json(res, 200, { mode: 'live', sources: 'search', text });
      } catch (e){
        return json(res, 200, { mode: 'live', sources: 'failed', error: String(e && e.message || e) });
      }
    }

    if (p.startsWith('/api/')) return json(res, 404, { ok: false, error: 'no such endpoint' });

    /* the gated surfaces: a passcode page, never the page itself */
    if (GATED.has(p)){
      if (!PASSCODE) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(LOGIN_PAGE(true)); }
      if (!isStaff(req)) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(LOGIN_PAGE(false)); }
    }

    /* static files from one root, nothing outside it */
    const rel = normalize(decodeURIComponent(p)).replace(/^(\.\.[/\\])+/, '');
    let file = join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(ROOT)) return json(res, 403, { ok: false });
    let buf;
    try { buf = await readFile(file); }
    catch (e){
      if (!extname(file)){
        file = join(file, 'index.html');
        try { buf = await readFile(file); } catch (e2){ res.writeHead(404); return res.end('not found'); }
      } else { res.writeHead(404); return res.end('not found'); }
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(buf);
  } catch (e){
    json(res, 500, { ok: false, error: String(e && e.message || e) });
  }
}).listen(PORT, () => console.log('ALICE on ' + PORT + ' · mode ' + MODE + ' · gate ' + (PASSCODE ? 'on' : 'locked (no ALICE_PASSCODE)')));
