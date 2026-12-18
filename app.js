/* =====================================================================
   ALICE · the child surface
   She is a real 3D character on a stage. Before she asks a child
   anything she shows the method she is using and where it comes from.
   The questions are a tree, not a list: an answer changes what she
   asks next, and everything she hears goes into a learner profile that
   the session is built from and that survives to the next visit.
   ===================================================================== */

const ST = { name: '', form: 'girl', screen: 'start', step: 0, done: false, busy: false, node: null, count: 0, back: false };

/* the child picks who ALICE is; the name and the way of talking follow the pick */
const CHARS = {
  girl: { name: 'أليس', latin: 'ALICE',
          head2: 'هنتكلم شوية، وبعدها نبدأ.',
          open: 'أهلاً يا {name}. أنا {me}. قبل أي حاجة، إيه أحلى حاجة حصلتلك النهاردة؟',
          back: 'أهلاً يا {name}. أنا {me}. فاكرة اللي قلتيه المرة اللي فاتت.',
          close: 'كفاية عليّا كده. بقى عندي صورة عنك، وهبني عليها الجلسة.' },
  boy:  { name: 'علي', latin: 'ALI',
          head2: 'هسألك شوية أسئلة، وبعدها نبدأ.',
          open: 'أهلاً {name}. أنا {me}. أول سؤال على طول: إيه أحلى حاجة حصلتلك النهاردة؟',
          back: 'أهلاً {name}. أنا {me}. فاكر اللي قلته المرة اللي فاتت.',
          close: 'تمام، كفاية كده. عرفت منك حاجات كفاية، وهبني عليها الجلسة.' }
};
const ME = () => CHARS[ST.form] || CHARS.girl;

/* ---------------- the safety gate: before anything reads the words ---------------- */
const SAFETY = {
  stop: [
    /أذي|أأذي|هأذي|أجرح نفسي|أموت|أقتل نفسي|أنهي حياتي|مش عايز أعيش|مش عاوزة أعيش|انتحار/,
    /بيضربني|بيضربوني|بيأذيني|بيتحرش|تحرش|بيمسني|حد لمسني|محدش يحبني|بيكرهوني/,
    /kill myself|hurt myself|suicide|abuse|hit me|touch me|nobody loves me/i
  ],
  decide(text){
    const t = String(text || '');
    for (const re of this.stop) if (re.test(t)) return { decision: 'stop' };
    return { decision: 'ok' };
  }
};

/* ---------------- the research: what she read before asking ---------------- */
const SOURCES = {
  pashler: { who: 'Pashler, McDaniel, Rohrer & Bjork', year: 2008,
    title: 'Learning Styles: Concepts and Evidence',
    where: 'Psychological Science in the Public Interest 9(3), 105-119',
    url: 'https://journals.sagepub.com/doi/full/10.1111/j.1539-6053.2009.01038.x' },
  zimmerman: { who: 'Zimmerman', year: 2002,
    title: 'Becoming a Self-Regulated Learner: An Overview',
    where: 'Theory Into Practice 41(2), 64-72',
    url: 'https://www.tandfonline.com/doi/abs/10.1207/s15430421tip4102_2' },
  karabenick: { who: 'Karabenick & Dembo', year: 2011,
    title: 'Understanding and facilitating self-regulated help seeking',
    where: 'New Directions for Teaching and Learning',
    url: 'https://onlinelibrary.wiley.com/doi/10.1002/tl.442' },
  hidi: { who: 'Hidi & Renninger', year: 2006,
    title: 'The Four-Phase Model of Interest Development',
    where: 'Educational Psychologist',
    url: 'https://works.swarthmore.edu/fac-education/12/' },
  angell: { who: 'Angell, Alexander & Hunt', year: 2015,
    title: 'Draw, write and tell: the draw and write research method',
    where: 'Journal of Early Childhood Research',
    url: 'https://journals.sagepub.com/doi/10.1177/1476718X14538592' }
};

const METHODS = [
  { id: 'nostyles',
    name: 'مش هسألك بتتعلم بالصورة ولا بالكلام',
    why: 'فكرة إن حد بيتعلم بالصورة وحد بالكلام مش مثبتة في البحث. فمش هسألك عنها، هسألك عن حاجة حصلت فعلاً.',
    src: 'pashler' },
  { id: 'episode',
    name: 'هسألك عن مرة اتعلمت فيها حاجة',
    why: 'اللي بيتعلم كويس بيراجع اللي عمله بنفسه: خطّط، عمل، وبعدها فكر في اللي حصل. فبسألك عن واقعة حقيقية مش عن رأيك في نفسك.',
    src: 'zimmerman' },
  { id: 'help',
    name: 'هسألك بتعمل إيه لما تلاقي حاجة صعبة',
    why: 'طلب المساعدة مش ضعف، ده تصرف بيعرفه المتعلم الشاطر. اللي بيسكت أو بيسيب الموضوع هو اللي محتاج دعم.',
    src: 'karabenick' },
  { id: 'interest',
    name: 'هسألك بتختار تعمل إيه في وقتك الفاضي',
    why: 'الاهتمام بيبدأ من حاجة لفتت نظرك وبعدها بيكبر لما تسأل عنها أكتر. اختيارك في وقتك الحر بيقول أكتر من كلمة "بحب".',
    src: 'hidi' },
  { id: 'onebyone',
    name: 'سؤال واحد في المرة، وبكلامك انت',
    why: 'الأطفال بيدوا إجابة أدق لما السؤال يبقى محدد وملموس، ولما يشرحوا بكلامهم بدل ما نختارلهم من اختيارات.',
    src: 'angell' }
];
const METH = id => METHODS.find(m => m.id === id);

/* ---------------- the questions: a tree, not a list ---------------- */
const WORDS = t => String(t || '').trim().split(/\s+/).filter(Boolean).length;

const TREE = {
  mood: {
    ask: 'إيه أحلى حاجة حصلتلك النهاردة؟',
    why: 'ببدأ بحاجة سهلة ومحددة، عشان أعرف انت بتحكي كتير ولا بتحب الاختصار.',
    src: 'angell',
    read(t, p){ p.mood = WORDS(t) > 5 ? 'talkative' : 'brief'; p.notes.push({ q: 'mood', a: t.trim().slice(0, 160) }); },
    next(t){ return WORDS(t) < 3 ? 'mood2' : 'episode'; }
  },
  mood2: {
    ask: 'معلش، سؤال تاني: آخر حاجة ضحكت من قلبك إمتى؟',
    why: 'لما الإجابة تيجي قصيرة بسأل سؤال أسهل وأقرب، بدل ما أزنق الطفل بسؤال تاني صعب.',
    src: 'angell',
    read(t, p){ p.mood = 'brief'; p.notes.push({ q: 'mood2', a: t.trim().slice(0, 160) }); },
    next(){ return 'episode'; }
  },
  episode: {
    ask: 'فكرني بحاجة اتعلمتها وطلعت سهلة عليك. عملت إيه في الأول؟',
    why: METH('episode').why,
    src: 'zimmerman',
    read(t, p){
      const s = String(t);
      p.style = /شوفت|بصيت|اتفرجت|فيديو|صورة|حد ورى|وراني/.test(s) ? 'modelling'
              : /مارست|كررت|جربت|بإيدي|عملتها كتير|تمرين/.test(s) ? 'practice'
              : /شرحلي|حكالي|قالي|اتكلم|سمعت/.test(s) ? 'explanation'
              : 'mixed';
      p.notes.push({ q: 'episode', a: s.trim().slice(0, 200) });
    },
    next(t){ return /مش فاكر|معرفش|مفيش|مش عارف/.test(String(t)) ? 'episode2' : 'stuck'; }
  },
  episode2: {
    ask: 'خد مثال: حد ورى حاجة مرة وانت عملتها بعده. اتعلمت إيه كده؟',
    why: 'لما مفيش واقعة في الدماغ، المثال الملموس بيساعد الطفل يفتكر، وبعدها بنسأل عن اللي حصل.',
    src: 'angell',
    read(t, p){
      const s = String(t);
      p.style = /شوفت|بصيت|وراني|فيديو/.test(s) ? 'modelling'
              : /مارست|كررت|جربت|بإيدي/.test(s) ? 'practice' : 'explanation';
      p.notes.push({ q: 'episode2', a: s.trim().slice(0, 200) });
    },
    next(){ return 'stuck'; }
  },
  stuck: {
    ask: 'لما تلاقي حاجة صعبة في الحصة، بتعمل إيه؟',
    why: METH('help').why,
    src: 'karabenick',
    read(t, p){
      const s = String(t);
      p.help = /مدرس|مدرسة|أستاذ|مس|سألت حد كبير/.test(s) ? 'teacher'
             : /صاحبي|صحابي|زميلي|حد من الفصل/.test(s) ? 'friend'
             : /أجرب|أحاول|أفكر/.test(s) ? 'alone'
             : 'stops';
      p.notes.push({ q: 'stuck', a: s.trim().slice(0, 200) });
    },
    next(t, p){ return p.help === 'stops' ? 'stuck2' : 'interest'; }
  },
  stuck2: {
    ask: 'ولو حد كبير قرب منك وسألك: محتاج مساعدة؟ هتعمل إيه؟',
    why: 'بسأل عن اللحظة اللي المساعدة بتتعرض فيها، لأن دي اللي بتفرق مع اللي بيسكت.',
    src: 'karabenick',
    read(t, p){
      p.help2 = String(t).trim().slice(0, 160);
      p.notes.push({ q: 'stuck2', a: p.help2 });
    },
    next(){ return 'interest'; }
  },
  interest: {
    ask: 'لو عندك نص ساعة فاضية في المدرسة، هتعمل إيه؟',
    why: METH('interest').why,
    src: 'hidi',
    read(t, p){ p.interest = String(t).trim().slice(0, 80); p.notes.push({ q: 'interest', a: p.interest }); },
    next(t){ return !String(t).trim() || /مش عارف|معرفش|مفيش/.test(String(t)) ? 'interest2' : 'encourage'; }
  },
  interest2: {
    ask: 'حاجة بتحب تعملها لوحدك، حتى لو صغيرة؟',
    why: 'بسأل تاني بصيغة أضيق، لأن "وقت فاضي في المدرسة" مش وقت حر فعلاً عند كتير من الأطفال.',
    src: 'hidi',
    read(t, p){ p.interest = String(t).trim().slice(0, 80); p.notes.push({ q: 'interest2', a: p.interest }); },
    next(){ return 'encourage'; }
  },
  encourage: {
    ask: 'آخر سؤال: لما حد يشجعك، إيه الكلام اللي بيفرق معاك فعلاً؟',
    why: 'الكلام اللي بيفرق مع الطفل بيختلف من واحد لواحد، والجلسة بتقفل بيه عشان يبقى فيه حاجة تخصه هو.',
    src: 'zimmerman',
    read(t, p){ p.encourage = String(t).trim().slice(0, 80); p.notes.push({ q: 'encourage', a: p.encourage }); },
    next(){ return null; }
  },
  back1: {
    ask: 'إيه اللي اتغير عندك من آخر مرة؟',
    why: 'بسأل عن التغيير الأول، لأن الملف اللي عندي ممكن يكون بقى قديم.',
    src: 'zimmerman',
    read(t, p){ p.change = String(t).trim().slice(0, 200); p.notes.push({ q: 'back1', a: p.change }); },
    next(){ return 'back2'; }
  },
  back2: {
    ask: 'إيه أصعب حاجة حصلتلك في المدرسة الأسبوع ده؟',
    why: 'الصعب بيتحرك من أسبوع لأسبوع، فبسأل عنه من جديد بدل ما أفترض إنه زي ما كان.',
    src: 'karabenick',
    read(t, p){ p.hard = String(t).trim().slice(0, 160); p.notes.push({ q: 'back2', a: p.hard }); },
    next(){ return null; }
  }
};

/* ---------------- the learner profile ---------------- */
const KEY = 'alice.profile.v1';
const PROFILE = { mood: '', style: '', help: '', help2: '', hard: '', interest: '', encourage: '', change: '', notes: [], sessions: 0 };

function loadProfile(){
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return null;
    Object.assign(PROFILE, p);
    if (!Array.isArray(PROFILE.notes)) PROFILE.notes = [];
    return PROFILE;
  } catch (e){ return null; }
}
function saveProfile(){
  try { localStorage.setItem(KEY, JSON.stringify(PROFILE)); } catch (e){}
  try {
    fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(PROFILE) }).catch(() => {});
  } catch (e){}
}

async function apiState(){
  try {
    const r = await fetch('/api/state', { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch (e){ return null; }
}

async function apiMode(){
  try { const r = await fetch('/api/mode', { cache: 'no-store' }); if (!r.ok) return 'local'; return (await r.json()).mode || 'local'; }
  catch (e){ return 'local'; }
}

/* ---------------- the stage ---------------- */
const STAGE_UI = {
  ready: false,
  async mount(){
    const c = document.getElementById('stage');
    try {
      STAGE.base = '';
      STAGE.models = { girl: 'vroid/Sendagaya_Shino.vrm', boy: 'vroid/Sakurada_Fumiriya.vrm' };
      STAGE.hairTrim = { girl: 89 };
      await STAGE.mount(c);
      await STAGE.load(ST.form === 'boy' ? 'boy' : 'girl');
      this.fit();
      this.ready = true;
    } catch (e){
      document.getElementById('mode').textContent = 'تعذّر تشغيل المجسم';
    }
  },
  fit(){
    if (!STAGE.vrm) return;
    const h = STAGE.vrm.humanoid.getNormalizedBoneNode('head');
    const p = h.position.clone(); h.getWorldPosition(p);
    STAGE.camera.fov = 30; STAGE.camera.updateProjectionMatrix();
    STAGE.camera.position.set(0, p.y - 0.07, 1.45);
    STAGE.camera.lookAt(0, p.y - 0.07, 0);
  },
  async setForm(form){
    ST.form = form;
    applyChar();
    if (STAGE.vrm) { await STAGE.load(form); this.fit(); }
  }
};

/* ---------------- ALICE speaks ---------------- */
const ALICE = {
  say(text, mood){
    const el = document.getElementById(ST.screen === 'session' ? 'line2' : 'line');
    el.textContent = text;
    if (STAGE.vrm){ STAGE.setMood(mood || 'warm'); STAGE.speak(text); }
  },
  listen(){ if (STAGE.vrm) STAGE.setMood('listening'); }
};

/* ---------------- screens ---------------- */
function show(name){
  ST.screen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const target = document.getElementById('s-' + name);
  const wrap = document.getElementById('stagewrap');
  if (wrap && target && wrap.parentElement !== target) target.prepend(wrap);
  target.classList.add('on');
  if (name !== 'start' && name !== 'research') setTimeout(() => STAGE_UI.fit(), 60);
}

function fill(q){
  return q.replace('{open}', ME().open)
          .replace(/\{name\}/g, ST.name)
          .replace(/\{me\}/g, ME().name);
}

function applyChar(){
  const c = ME();
  const tag = document.getElementById('tag');
  const eb = document.getElementById('eyebrow-name');
  const h1 = document.getElementById('h1-start');
  if (tag) tag.textContent = c.latin;
  if (eb) eb.textContent = c.latin;
  if (h1) h1.innerHTML = 'أنا ' + c.name + '.<br>' + c.head2;
  document.querySelectorAll('#who, #who2').forEach(e => e.textContent = c.name);
}

/* ---------------- the research screen ---------------- */
function buildResearch(){
  const host = document.getElementById('methods');
  host.innerHTML = '';
  METHODS.forEach(m => {
    const s = SOURCES[m.src];
    const d = document.createElement('div');
    d.className = 'm-card';
    const h = document.createElement('h3'); h.textContent = m.name;
    const p = document.createElement('p'); p.textContent = m.why;
    const c = document.createElement('p'); c.className = 'cite';
    c.textContent = s.who + ' (' + s.year + ') · ' + s.title + ' · ' + s.where;
    d.appendChild(h); d.appendChild(p); d.appendChild(c);
    host.appendChild(d);
  });
  document.getElementById('r-h1').textContent = ST.back
    ? 'المرة دي هسألك سؤالين بس، والباقي عندي.'
    : 'قبل ما أسألك، دوّرت إزاي أعرف حد جديد.';
  document.getElementById('r-foot').textContent = ST.back
    ? 'الملف اللي عندي من آخر مرة بيحدد الأسئلة، والجديد بيضاف عليه.'
    : 'المنهج والمصادر بيتبنوا على بحث منشور، والأسئلة نفسها بتتغير حسب إجاباتك.';
}

/* ---------------- the conversation ---------------- */
async function begin(){
  /* this browser gets its own binding to the child profile, so the child
     surface can never read another child's data */
  let st = null;
  try {
    const r = await fetch('/api/child/start', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: ST.name }) });
    if (r.ok) st = await r.json();
  } catch (e){}
  if (!st) st = await apiState();
  let stored = null;
  if (st && st.child && st.child.name){ Object.assign(PROFILE, st.child); stored = PROFILE; }
  else stored = loadProfile();
  PROFILE.name = ST.name;
  ST.back = !!(stored && stored.sessions > 0);
  ST.node = ST.back ? 'back1' : 'mood';
  ST.count = 0;
  ST.done = false;
  PROFILE.sessions = (PROFILE.sessions || 0);
  show('research');
  buildResearch();
}

function startTalk(){
  show('talk');
  ST.count = 1;
  setTimeout(() => {
    const c = ME();
    if (ST.back){
      const bits = [];
      if (PROFILE.interest) bits.push('إن ' + PROFILE.interest + ' هو اللي بيشدك');
      if (PROFILE.style) bits.push('وإن ' + STYLE_WORD(PROFILE.style));
      ALICE.say(fill(c.back) + (bits.length ? ' ' + bits.join('، ') + '.' : ''), 'warm');
      setTimeout(() => { askNode(); }, 2400);
    } else {
      ALICE.say(fill(c.open), 'warm');
      updateWhy();
      label();
    }
  }, 380);
}

const STYLE_WORD = s => s === 'modelling' ? 'بتفهم أسرع لما حد وريك'
  : s === 'practice' ? 'بتفهم أسرع لما تجرب بإيدك'
  : s === 'explanation' ? 'بتفهم أسرع لما حد يشرحلك'
  : 'بتفهم لما تشوف وتجرب مع بعض';

function askNode(){
  const n = TREE[ST.node];
  if (!n){ finish(); return; }
  ALICE.say(n.ask, 'curious');
  updateWhy();
  label();
  ST.busy = false;
}

function label(){
  const el = document.getElementById('step-label');
  el.textContent = ST.done ? 'خلصنا' : ('سؤال ' + ST.count);
}

function updateWhy(){
  const btn = document.getElementById('why-btn');
  const n = TREE[ST.node];
  btn.hidden = !n;
}

function openWhy(){
  const n = TREE[ST.node];
  if (!n) return;
  const s = SOURCES[n.src];
  document.getElementById('why-name').textContent = n.why;
  document.getElementById('why-why').textContent = 'السؤال: ' + n.ask;
  document.getElementById('why-cite').textContent = s.who + ' (' + s.year + ') · ' + s.title + ' · ' + s.where;
  document.getElementById('why-link').href = s.url;
  document.getElementById('why-sheet').classList.add('on');
}

function reply(text){
  const t = String(text || '').trim();
  if (!t || ST.busy || ST.done) return;

  /* the gate runs before anything else touches the words */
  if (SAFETY.decide(t).decision === 'stop'){
    PROFILE.locked = true; saveProfile();
    try { fetch('/api/safety', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ child: ST.name, kind: 'stop', at_client: new Date().toISOString() }) }).catch(() => {}); } catch (e){}
    document.getElementById('calm').classList.add('on');
    if (STAGE.vrm) STAGE.setMood('calm');
    return;
  }

  ST.busy = true;
  document.getElementById('heard').textContent = 'سمعت: ' + t;

  const n = TREE[ST.node];
  if (n){
    if (n.read) n.read(t, PROFILE);
    const nxt = n.next ? n.next(t, PROFILE) : null;
    ST.node = nxt;
  } else ST.node = null;

  saveProfile();

  setTimeout(() => {
    if (!ST.node){ finish(); return; }
    ST.count++;
    askNode();
  }, 900);
}

function finish(){
  ST.done = true;
  ALICE.say(ME().close, 'pleased');
  label();
  setTimeout(() => { ST.busy = false; buildSession(); }, 2200);
}

/* ---------------- the session, built from what she heard ---------------- */
function buildSession(){
  const p = PROFILE;
  const interest = p.interest || 'حاجة انت بتحبها';
  const hard = p.hard || 'الحاجة الصعبة';
  const first = p.style === 'modelling'
      ? 'هبدأ وأنا بوريك. هحكيلك عن ' + interest + ' وأنا بصورها قدامك.'
      : p.style === 'practice'
      ? 'هبدأ بإيدينا. هنعمل حاجة صغيرة عن ' + interest + '، وهتعملها انت.'
      : p.style === 'explanation'
      ? 'هبدأ وأنا بحكيلك. هحكيلك عن ' + interest + ' وأنا بسألك في النص.'
      : 'هبدأ بالسؤال. هسألك عن ' + interest + ' وأنا ماشية معاك.';
  const second = 'وفي النص هندخل على ' + hard + '، بس بالطريقة اللي تناسبك.';
  const third = p.encourage ? 'وآخر حاجة: ' + p.encourage + '، ده اللي هنقوله في الآخر.' : '';
  document.getElementById('line2').textContent = first + ' ' + second + (third ? ' ' + third : '');
  const m = document.getElementById('method2');
  const helpLine = p.help === 'stops'
    ? 'وهدّي بالي: انت قلت إنك بتسكت لما تلاقي حاجة صعبة، فهسألك بنفسي كل شوية بدل ما أستنى.'
    : p.help === 'teacher' ? 'وانت بتسأل المدرس لما تلاقي حاجة صعبة، فده شيء هنبني عليه.'
    : p.help === 'friend' ? 'وانت بتسأل صاحبك، فهخلي في وسط الجلسة حاجة تعملها مع حد.'
    : '';
  m.textContent = helpLine;
  if (STAGE.vrm){ STAGE.setMood('warm'); STAGE.speak(first); }
  document.getElementById('heard2').textContent = '';
  PROFILE.sessions = (PROFILE.sessions || 0) + 1;
  saveProfile();
  show('session');
}

/* ---------------- wiring ---------------- */
window.addEventListener('DOMContentLoaded', () => {
  const nameField = document.getElementById('f-name');
  const go = document.getElementById('go');
  const send = document.getElementById('send');
  const say = document.getElementById('f-say');

  nameField.addEventListener('input', () => { go.disabled = nameField.value.trim().length < 2; });
  nameField.addEventListener('keydown', e => { if (e.key === 'Enter' && !go.disabled) go.click(); });

  document.getElementById('pick').addEventListener('click', async e => {
    const b = e.target.closest('button[data-form]');
    if (!b) return;
    document.querySelectorAll('#pick button').forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', 'true');
    await STAGE_UI.setForm(b.dataset.form);
  });

  go.addEventListener('click', () => { ST.name = nameField.value.trim(); begin(); });
  document.getElementById('r-go').addEventListener('click', () => { startTalk(); });

  const submit = () => { const v = say.value; say.value = ''; reply(v); };
  send.addEventListener('click', submit);
  say.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); submit(); } });
  say.addEventListener('input', () => { say.style.height = '46px'; say.style.height = Math.min(120, say.scrollHeight) + 'px'; });

  document.getElementById('why-btn').addEventListener('click', openWhy);
  document.getElementById('why-close').addEventListener('click', () => document.getElementById('why-sheet').classList.remove('on'));

  document.getElementById('next').addEventListener('click', () => { ALICE.say('يلا. أنا معاك.', 'warm'); });

  applyChar();
  STAGE_UI.mount();
  apiMode().then(m => {
    ST.live = (m === 'live');
    const el = document.getElementById('mode');
    if (el) el.textContent = ST.live ? 'وضع حقيقي · موديل متصل' : 'وضع محلي · بدون موديل';
    const note = document.getElementById('r-mode');
    if (note) note.textContent = ST.live
      ? 'المفتاح متوصل: أليس بتدوّر لكل طفل، والمصادر اللي استخدمتها بتتسجل مع الجلسة.'
      : 'وضع محلي: البحث ده قراءة ثابتة للمصادر الخمسة، مش بحث حقيقي. لما المفتاح يتوصل، أليس هتدوّر لكل طفل وتذكر اللي استخدمته.';
  });
});
