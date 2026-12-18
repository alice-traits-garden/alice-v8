/* the teacher surface. It reads the child the server holds; the sample
   roster stays under it so the screen is never empty in a demo. */

const ROSTER = [
  { name: 'مريم', form: 'girl', locked: false, seen: 'النهاردة ١١:٢٠',
    p: { style: 'modelling', help: 'stops', interest: 'بحب أرسم', encourage: 'لما حد يقولي إنه فخور بيا', hard: 'الرياضيات', sessions: 2, mood: 'brief' } },
  { name: 'يوسف', form: 'boy', locked: false, seen: 'امبارح ٠٩:٠٥',
    p: { style: 'practice', help: 'teacher', interest: 'الكورة', encourage: 'لما حد يقولي إني اتحسنت', hard: 'الإنجليزي', sessions: 1, mood: 'talkative' } },
  { name: 'سلمى', form: 'girl', locked: true, seen: 'النهاردة ١٠:٤٠',
    p: { style: 'explanation', help: 'friend', interest: 'القصص', encourage: '', hard: '', sessions: 1, mood: 'brief' } }
];

const STYLE = { modelling: 'بيتفهم أسرع لما حد وريه', practice: 'بيتفهم أسرع لما يجرب بإيده',
  explanation: 'بيتفهم أسرع لما حد يشرحله', mixed: 'بيتفهم لما يشوف ويجرب مع بعض' };
const HELP = { teacher: 'بيسأل المدرس', friend: 'بيسأل صاحبه', alone: 'بيحاول لوحده',
  stops: 'بيسكت وبيستنى الحصة تخلص', '': 'لسه مش واضح' };

const roster = document.getElementById('roster');

async function loadReal(){
  try {
    const r = await fetch('/api/state', { cache: 'no-store' });
    if (!r.ok) return null;
    const st = await r.json();
    const p = st && st.child;
    if (!p || !p.name) return null;
    const locked = !!p.locked || (st.events || []).some(e => e.child === p.name && e.kind === 'stop');
    return { name: p.name, form: p.form === 'boy' ? 'boy' : 'girl', locked, seen: 'من السيرفر', real: true,
      p: { style: p.style || 'mixed', help: p.help || '', interest: p.interest || '',
           encourage: p.encourage || '', hard: p.hard || '', sessions: p.sessions || 1, mood: p.mood || '' } };
  } catch (e){ return null; }
}

function paint(list){
  roster.innerHTML = '';
  list.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'row';
    b.innerHTML = '<span><span class="nm">' + c.name + '</span><span class="sub">آخر جلسة ' + c.seen + '</span></span>' +
                  '<span class="dot' + (c.locked ? ' warn' : '') + '"></span>';
    b.addEventListener('click', () => open_(i, list));
    roster.appendChild(b);
  });
}

function hideStageWait(){
  const w = document.querySelector('.stagewait');
  if (!w) return;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (w.parentNode) w.remove(); }));
}

function kv(k, v){ return '<div class="kv"><span>' + k + '</span><span>' + v + '</span></div>'; }

function open_(i, list){
  const c = list[i];
  const p = c.p;
  const host = document.getElementById('detail');
  host.innerHTML =
    '<div class="card">' +
      '<div class="stagebox"><canvas id="t-stage"></canvas><div class="stagewait">بتظهر أليس…</div></div>' +
      '<h2 style="font-size:20px;font-weight:400;margin:16px 0 4px">' + c.name + '</h2>' +
      (c.real ? '<p class="fine">الملف ده جاي من جلسة الطفل على السيرفر، مش بيانات تجريبية.</p>' : '') +
      '<p class="fine">' + (c.locked ? 'الشاشة مقفولة من جلسة النهاردة. المدرس هو اللي يفتحها.' : 'الشاشة مفتوحة، آخر جلسة ' + c.seen) + '</p>' +
      (c.locked ? '<div class="note">الجلسة وقفت عند رسالة الأمان، والطفل مقفول على الشاشة الهادية. حد كبير في المدرسة لازم يعرف.</div>' : '') +
      '<div style="margin-top:14px">' +
        kv('بيفهم إزاي', STYLE[p.style] || STYLE.mixed) +
        kv('لما يلاقي حاجة صعبة', HELP[p.help] || HELP['']) +
        kv('الصعب', p.hard || 'لسه مش معروف') +
        kv('بيحب', p.interest || 'لسه مش معروف') +
        kv('الكلام اللي بيفرق معاه', p.encourage || 'لسه مش معروف') +
        kv('جلسات', String(p.sessions)) +
      '</div>' +
      '<p class="fine">المنهج: Zimmerman (2002) · Karabenick &amp; Dembo (2011) · Hidi &amp; Renninger (2006). التفاصيل والمصادر في شاشة الطفل، سؤال بسؤال.</p>' +
      (c.locked ? '<div style="margin-top:14px"><button class="btn" id="unlock"><span>افتح الشاشة</span><span>←</span></button></div>' : '') +
    '</div>';
  if (c.locked){
    document.getElementById('unlock').addEventListener('click', async () => {
      c.locked = false;
      if (c.real){
        try { await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: c.name, locked: false, unlocked_by: 'teacher' }) }); } catch (e){}
      }
      open_(i, list);
    });
  }
  mountStage(c.form);
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function mountStage(form){
  try {
    STAGE.base = '';
    STAGE.models = { girl: 'vroid/Sendagaya_Shino.vrm', boy: 'vroid/Sakurada_Fumiriya.vrm' };
    STAGE.hairTrim = { girl: 89 };
    const box = document.querySelector('.stagebox');
    if (!STAGE.renderer){ await STAGE.mount(box.querySelector('canvas')); }
    else {
      box.innerHTML = '';
      const d = STAGE.renderer.domElement; d.style.width = '100%'; d.style.height = '100%'; box.appendChild(d);
      const w = document.createElement('div'); w.className = 'stagewait'; w.textContent = 'بتظهر أليس…'; box.appendChild(w);
    }
    await STAGE.load(form);
    STAGE.setMood('warm');
    const h = STAGE.vrm.humanoid.getNormalizedBoneNode('head');
    const p = h.position.clone(); h.getWorldPosition(p);
    STAGE.camera.fov = 26; STAGE.camera.updateProjectionMatrix();
    STAGE.camera.position.set(0, p.y - 0.02, 1.75);
    STAGE.camera.lookAt(0, p.y - 0.05, 0);
    hideStageWait();
  } catch (e){
    console.error('teacher stage: ALICE failed to load', e);
    const w = document.querySelector('.stagewait');
    if (w) w.textContent = 'تعذر تحميل أليس';
  }
}

(async () => {
  const real = await loadReal();
  const list = real ? [real].concat(ROSTER) : ROSTER;
  paint(list);
  open_(0, list);
})();
