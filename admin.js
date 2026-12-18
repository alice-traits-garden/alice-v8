/* the admin surface: the whole deployment at a glance, and the one honest
   line about what is running. No child's own data is opened here. */

const METHODS = [
  { name: 'وقعة حقيقية بدل رأي في النفس', n: 118, src: 'Zimmerman (2002)' },
  { name: 'بيسأل عن طلب المساعدة', n: 96, src: 'Karabenick & Dembo (2011)' },
  { name: 'بيسأل عن الاختيار في الوقت الحر', n: 71, src: 'Hidi & Renninger (2006)' },
  { name: 'سؤال واحد في المرة بكلام الطفل', n: 27, src: 'Angell, Alexander & Hunt (2015)' }
];
const TOTAL = METHODS.reduce((a, m) => a + m.n, 0);

document.getElementById('methods').innerHTML = METHODS.map(m =>
  '<div style="padding:12px 0;border-bottom:1px solid var(--line)">' +
    '<div class="line" style="border:0;padding:0"><span class="lbl">' + m.name + '</span>' +
    '<span class="num">' + m.n + ' · ' + Math.round(m.n / TOTAL * 100) + '%</span></div>' +
    '<div class="bar"><i style="width:' + Math.round(m.n / TOTAL * 100) + '%"></i></div>' +
    '<div class="src" style="font-family:var(--mono);font-size:9.5px;letter-spacing:.04em;color:var(--ink-4);margin-top:6px">' + m.src + '</div>' +
  '</div>').join('');

const FLAGS = [
  { who: 'سلمى · فصل 3/ب · مدرسة النور', when: 'النهاردة ١٠:٤٠', state: 'مقفولة · مستنية المدرس' },
  { who: 'حسن · فصل 2/أ · مدرسة الأمل', when: 'امبارح ١٢:١٥', state: 'اتصرف · الأخصائي الاجتماعي' }
];
document.getElementById('flags').innerHTML = FLAGS.map(f =>
  '<div class="flag"><span>' + f.who + '<br><span class="num" style="font-family:var(--mono);font-size:9px;color:var(--ink-4)">' + f.when + '</span></span>' +
  '<em>' + f.state + '</em></div>').join('');

async function serverTruth(){
  try {
    const r = await fetch('/api/state', { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch (e){ return null; }
}

document.getElementById('status').innerHTML =
  '<b style="font-weight:400;color:var(--ink)">اللي شغال دلوقتي</b><br>' +
  'واجهة الطفل والمنهج والمصادر: شغالين.<br>' +
  'شاشة المدرس وشاشة ولي الأمر: موجودين، على بيانات تجريبية.<br>' +
  'الموديل الحقيقي: مش متصل، محتاج مفتاح على السيرفر. لحد ساعتها كل حاجة بتشتغل محليًا ومكتوب على الشاشة كده.<br>' +
  'الصوت: مش مبني، محتاج محرك كلام على السيرفر.';

(async () => {
  const st = await serverTruth();
  const mode = st ? st.mode : 'local';
  const chip = document.createElement('div');
  chip.className = 'src';
  chip.style.cssText = 'font-family:var(--mono);font-size:9.5px;letter-spacing:.06em;color:var(--ink-3);margin-top:8px';
  chip.textContent = mode === 'live' ? 'المفتاح متوصل · الوضع حقيقي' : 'مفيش مفتاح في البيئة · الوضع محلي';
  document.getElementById('status').appendChild(chip);

  if (st && st.child && st.child.name){
    const first = document.querySelector('.kpis .kpi b');
    if (first) first.textContent = '1';
    const kpis = document.querySelectorAll('.kpis .kpi span');
    if (kpis[3]) kpis[3].textContent = 'جلسة من السيرفر';
    const host = document.getElementById('flags');
    const evs = (st.events || []).slice(-3).reverse();
    if (evs.length){
      host.innerHTML = evs.map(e => '<div class="flag"><span>' + (e.child || 'طفل') +
        '<br><span class="num" style="font-family:var(--mono);font-size:9px;color:var(--ink-4)">' + (e.at || '') + '</span></span>' +
        '<em>' + (st.child.locked ? 'مقفولة · مستنية المدرس' : 'اتفتحت') + '</em></div>').join('');
    }
  }
})();
