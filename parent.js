/* the parent surface: the same session, said plainly, with no score
   and no jargon, plus the one thing to do at home. */

const CHILD = { name: 'مريم', form: 'girl',
  p: { style: 'modelling', help: 'stops', interest: 'الرسم', encourage: 'لما حد يقولي إنه فخور بيا',
       hard: 'الرياضيات', sessions: 2, change: 'بقيت بروح المدرسة لوحدي' } };

const STYLE_TXT = {
  modelling: 'بتفهم أسرع لما حد يوريها الحاجة الأول، وبعدها تعملها بنفسها.',
  practice: 'بتفهم أسرع لما تجرب بإيدها وتكرر.',
  explanation: 'بتفهم أسرع لما حد يشرحلها وهي بتسمع، وبعدها تسأل.',
  mixed: 'بتفهم لما تشوف وتجرب مع بعض.'
};

function hideStageWait(){
  const w = document.querySelector('.stagewait');
  if (!w) return;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (w.parentNode) w.remove(); }));
}

function kv(k, v){ return '<div class="kv"><span>' + k + '</span><span>' + v + '</span></div>'; }

async function loadReal(){
  try {
    const r = await fetch('/api/state', { cache: 'no-store' });
    if (!r.ok) return;
    const st = await r.json();
    const p = st && st.child;
    if (!p || !p.name) return;
    CHILD.name = p.name;
    CHILD.form = p.form === 'boy' ? 'boy' : 'girl';
    CHILD.p = { style: p.style || 'mixed', help: p.help || '', interest: p.interest || CHILD.p.interest,
                encourage: p.encourage || CHILD.p.encourage, hard: p.hard || CHILD.p.hard,
                sessions: p.sessions || 1, change: p.change || CHILD.p.change };
    const h1 = document.querySelector('#s-parent h1');
    if (h1) h1.textContent = p.name + '.';
  } catch (e){}
}

function paint(){
  document.getElementById('body').innerHTML =
  '<div class="card">' +
    '<div class="stagebox"><canvas id="p-stage"></canvas><div class="stagewait">بتظهر أليس…</div></div>' +
    '<div style="margin-top:14px">' +
      kv('الجلسات', String(CHILD.p.sessions)) +
      kv('اتكلمنا عن', CHILD.p.interest) +
      kv('الصعب', CHILD.p.hard) +
      kv('الجديد من آخر مرة', CHILD.p.change) +
    '</div>' +
  '</div>' +
  '<div class="block"><h3>إيه اللي اتغير في الجلسة</h3>' +
    '<p>الجلسة اتبنت على حاجتين: ' + CHILD.p.interest + '، و' + CHILD.p.hard +
    '. والطريقة اتظبطت على إنها بتفهم بالصورة: ' + STYLE_TXT[CHILD.p.style] + '</p>' +
    '<p>وفي حاجة مهمة: مريم بتسكت لما تلاقي حاجة صعبة. الجلسة الجاية هتسألها بنفسها كل شوية بدل ما تستنى إن حد يسألها.</p></div>' +
  '<div class="block"><h3>حاجة واحدة تعملها في البيت</h3>' +
    '<p>لما تعمل حاجة في ' + CHILD.p.interest + '، قولها إنك فخور بيها. دي الكلمة اللي قالت إنها بتفرق معاها.</p>' +
    '<p>ولو شفتها واقفة في ' + CHILD.p.hard + '، اسألها سؤال صغير بدل ما تشرحلها من الأول. الحل هيوصله بنفسها.</p></div>' +
  '<div class="block"><h3>الأسئلة دي جاية منين</h3>' +
    '<p>الأسئلة مش من دماغ حد. أليس بتستخدم طرق منشورة في البحث، وبتوضح مصدر كل سؤال في شاشة الطفل.</p>' +
    '<p class="src">Zimmerman (2002) · Karabenick &amp; Dembo (2011) · Hidi &amp; Renninger (2006) · Angell, Alexander &amp; Hunt (2015)</p></div>' +
  '<div class="block"><p class="fine">مفيش درجة ومفيش ترتيب بين الأطفال. اللي هنا وصف لكيفية تعلمها، مش تقييم ليها.</p></div>'
}
(async () => {
  await loadReal();
  paint();
  try {
    STAGE.base = '';
    STAGE.models = { girl: 'vroid/Sendagaya_Shino.vrm', boy: 'vroid/Sakurada_Fumiriya.vrm' };
    STAGE.hairTrim = { girl: 89 };
    await STAGE.mount(document.getElementById('p-stage'));
    await STAGE.load(CHILD.form);
    STAGE.setMood('warm');
    const h = STAGE.vrm.humanoid.getNormalizedBoneNode('head');
    const p = h.position.clone(); h.getWorldPosition(p);
    STAGE.camera.fov = 26; STAGE.camera.updateProjectionMatrix();
    STAGE.camera.position.set(0, p.y - 0.02, 1.8);
    STAGE.camera.lookAt(0, p.y - 0.06, 0);
    hideStageWait();
  } catch (e){
    console.error('parent stage: ALICE failed to load', e);
    const w = document.querySelector('.stagewait');
    if (w) w.textContent = 'تعذر تحميل أليس';
  }
})();
