const $ = s => document.querySelector(s), API = 'http://localhost:5000';
const SES = [['04', 'Digital Images', 'session04_digital_images.py'], ['05', 'Histogram', 'session05_histogram.py'], ['06', 'Color Models', 'session06_color_models.py'], ['07', 'Quantization', 'session07_image_quantization.py']];
// Explanations per section (index 0 = imports/setup). Format: "code => simple explanation"
const EX = {
 '04': [
  ['cv2 => مكتبة OpenCV للتعامل مع الصور، و plt => لعرضها'],
  ['cv2.imread(path) => يقرأ ملف الصورة ويحوّله لمصفوفة أرقام NumPy بشكل (الطول، العرض، 3) وترتيب الألوان B,G,R', 'img.shape => يطلّع أبعاد الصورة (Height, Width, Channels)', 'img[0][0] => قيمة أول بكسل فوق شمال: [B, G, R]'],
  ['cv2.cvtColor(img, COLOR_BGR2GRAY) => يحوّل الصورة الملونة (3 قنوات) لرمادي (قناة واحدة، 0 أسود ... 255 أبيض)', 'cv2.threshold(gray, 127, 255, THRESH_BINARY) => أي بكسل أكبر من 127 يبقى 255 (أبيض) والباقي 0 (أسود): صورة أبيض وأسود بس'],
  ['cv2.resize(img, (300, 300)) => يغيّر حجم الصورة، والترتيب (العرض، الطول)', 'cv2.rotate(img, ROTATE_90_CLOCKWISE) => يلف الصورة 90 درجة مع عقارب الساعة (الطول والعرض يتبدلوا)'],
  ['cv2.cvtColor(img, COLOR_BGR2RGB) => OpenCV بتقرأ BGR و matplotlib بتتوقع RGB، فلازم نبدّلهم وإلا الألوان تتقلب', 'plt.imshow(gray, cmap="gray") => يعرض الصورة، و cmap ضروري للرمادي وإلا يتلوّن', 'plt.axis("off") => يخفي أرقام المحاور'],
  ['threshold(gray, 100, ...) => حد أقل من 127 فيطلع بيض أكتر', 'cv2.resize(img, (150, 150)) => صورة أصغر', 'cv2.rotate(img, ROTATE_180) => قلب الصورة رأساً على عقب']],
 '05': [
  ['numpy => للمصفوفات والعدّ، و matplotlib => للرسم'],
  ['cv2.imread(path, 0) => الرقم 0 معناه اقرأ الصورة رمادي مباشرة', 'gray.ravel() => يفرد المصفوفة (H, W) في صف واحد طوله H × W'],
  ['plt.hist(..., bins=256, range=(0,256)) => يعدّ كام بكسل في كل درجة سطوع من 0 لـ 255 ويرسمهم أعمدة (ده الهيستوجرام)'],
  ['np.zeros(256) => 256 خانة فاضية، خانة لكل درجة سطوع', 'hist_manual[pixel] += 1 => نمر على كل بكسل ونزوّد عدّاد درجته: نفس عمل plt.hist بس بإيدينا'],
  ['cv2.calcHist([gray],[0],None,[256],[0,256]) => نفس العدّ بسرعة، والناتج شكله (256, 1)', 'hist[0] => عدد البكسلات السوداء تماماً (قيمة 0)'],
  ['calcHist([img],[i],...) => هيستوجرام لكل قناة لوحدها: i=0 للأزرق، 1 للأخضر، 2 للأحمر، وكل واحدة بلونها'],
  ['mask[50:150, 50:150] = 255 => ماسك: مصفوفة سودا فيها مربع أبيض', 'calcHist([gray],[0],mask,...) => يعدّ البكسلات اللي داخل المربع بس'],
  ['calcHist(..., [16], ...) => 16 خانة بدل 256: كل 16 درجة سطوع تتجمع في خانة', 'hist_all.sum() == H*W => مجموع العدّ لازم يساوي عدد البكسلات، يعني كل بكسل اتعد مرة واحدة', 'mask_top[:H//2, :] = 255 => ماسك للنص العلوي بس']],
 '06': [
  ['numpy => لحسابات القنوات'],
  ['لو الصورة مش موجودة => الكود بيعمل صورة تجريبية: 4 مربعات ألوان ودايرة بيضا في النص'],
  ['bgr_image / 255.0 => يحوّل القيم من 0..255 إلى 0..1 عشان نقدر نطرح', 'C = 1 - R, M = 1 - G, Y = 1 - B => CMY هو "عكس" RGB: السيان بيمتص الأحمر والماجنتا الأخضر والأصفر الأزرق', 'np.round(cmy * 255).astype(uint8) => نرجّع القيم لـ 0..255 عشان تتعرض'],
  ['K = 1 - max(R, G, B) => قناة الحبر الأسود (Key)، لأن خلط C+M+Y مش بيدي أسود حقيقي', 'C = (1 - R - K) / (1 - K) => نطرح الأسود من الألوان قبل ما نحسبها (وكذلك M و Y)', '+ 1e-10 => عشان القسمة ما تبقاش على صفر في البكسل الأسود (K = 1)'],
  ['imshow بيعتبر أي 4 قنوات RGBA => فبنعرض كل حبر لوحده بـ cmap="gray_r" (الأغمق = حبر أكتر)', 'reconstructed = 255 × (1 - C) × (1 - K) => نرجّع RGB من CMYK عشان نتأكد إن الألوان اتحفظت'],
  ['rgb_to_cmyk(r, g, b) => نفس المعادلات بس على بكسل واحد وتدخل له قيم 0..255', 'test_colors => نجرّب أبيض وأسود وأحمر وأخضر وأزرق وأصفر ونتأكد من النتايج: مثلاً الأسود K=1 والأبيض كله 0']],
 '07': [
  ['numpy و cv2 و matplotlib'],
  ['لو الصورة مش موجودة => الكود بيعمل صورة تجريبية فيها تدرج لوني ودايرة بيضا', 'cv2.cvtColor(bgr, COLOR_BGR2RGB) => نبدّل الترتيب لـ RGB للعرض'],
  ['np.linspace(0, image.max(), 2**bits) => يعمل حدود المستويات: مثلاً 3 bits يعني 8 مستويات متساوية بين 0 وأعلى قيمة', 'np.digitize(image, bins) => يقول كل بكسل واقع في أنهي مستوى', 'bins[index - 1] => نستبدل قيمة البكسل بقيمة بداية مستواه، فبتبقى عندنا 2^bits قيمة مختلفة بس'],
  ['5 / 4 / 3 / 2 bit بجانب الأصلية => كل ما قلّلنا الـ bits الصورة بتبقى متقطّعة وتظهر خطوط بدل التدرج الناعم'],
  ['test_image = [[0, 50, 100, 150, 200, 255]] => نفس الفكرة على مصفوفة صغيرة نشوف الأرقام بنفسنا', '2-bit => 4 قيم ممكنة بس، و 1-bit => قيمتين بس (0 و 255)']]
};
const S = {sid: '04', blob: null, backend: false, py: null, cache: {}, code: {}, secs: []};
const imgSrc = s => s.startsWith('data:') ? s : 'data:image/png;base64,' + s;   // Python sends raw base64, JavaScript sends a data URL
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

async function ping() {
  // On GitHub Pages (a public https site) do NOT call localhost: nobody else has your Python server, and browsers show a
  // "local network" permission prompt. To use your laptop's Python backend from the Pages link, open it with ?backend=1
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1', ''].includes(location.hostname) || /[?&]backend=1/.test(location.search);
  S.backend = false;
  if (local) try { S.backend = (await fetch(API + '/api/ping', {signal: AbortSignal.timeout(1500)})).ok; } catch { S.backend = false; }
  $('#status').textContent = S.backend ? 'Python on your laptop (OpenCV / NumPy / Matplotlib)' : 'JavaScript simulation of the original code (same operations and results)';
}
function setImage(src) {   // scale to max 400 px, keep as JPEG for the original code to read
  const im = new Image();
  im.onload = () => {
    const s = Math.min(1, 400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); S.canvas = c;
    c.toBlob(b => { S.blob = b; S.cache = {}; $('#preview').src = c.toDataURL(); show(); }, 'image/jpeg', .92);
  };
  im.src = src;
}
function sample() { setImage(SAMPLE_DATA_URL); }   // default picture is embedded in sample-data.js
function split(code) {   // cut the ORIGINAL file at its "# ===== / # N. TITLE / # =====" banners
  const L = code.split('\n'), m = [];
  for (let i = 0; i < L.length - 2; i++) if (/^\s*# =+$/.test(L[i]) && /^\s*# \d+\./.test(L[i + 1]) && /^\s*# =+$/.test(L[i + 2])) m.push(i);
  const mk = (a, b, title, num) => ({title, num, start: a + 1, text: L.slice(a, b).join('\n').trimEnd()});
  return [mk(0, m[0], 'Imports & file header', '0'), ...m.map((a, k) => { const t = L[a + 1].match(/# (\d+)\.\s*(.*)/); return mk(a, m[k + 1] ?? L.length, t[2], t[1]); })];
}
const secOf = line => { if (!line) return S.secs.length - 1; let k = 0; S.secs.forEach((s, i) => { if (s.start <= line) k = i; }); return k; };
async function show() {
  const [id, name, file] = SES.find(x => x[0] === S.sid);
  const code = S.code[id] ||= (typeof SESSIONS_SRC !== 'undefined' && SESSIONS_SRC[file]) || await (await fetch('sessions/' + file)).text();
  S.secs = split(code); $('#t').textContent = `Session ${id} - ${name}`; $('#src').href = 'sessions/' + file; $('#src').textContent = 'Open the original file: sessions/' + file;
  $('#out').innerHTML = LAB.html(id) + S.secs.map((s, i) => `<article class="sec glass" data-i="${i}"><header><span class="n">${s.num}</span><h3>${esc(s.title)}</h3>${i ? '<button class="btn">Run</button>' : ''}</header>
    <pre class="code">${esc(s.text).split('\n').map(l => l.replace(/(#.*)$/, '<i>$1</i>')).join('\n')}</pre>
    <ul class="ex">${(EX[id][i] || []).map(e => { const [c, t] = e.split(' => '); return `<li><code>${esc(c)}</code><span>${t || ''}</span></li>`; }).join('')}</ul><div class="res"></div></article>`).join('');
  if (S.canvas) LAB.init(id, S.canvas);
}
function execute(sid, msg) {   // runs the whole original file once; results are cached
  return S.cache[sid] ||= (async () => {
    await ping();
    if (S.backend) { const f = new FormData(); f.append('image', S.blob); return (await (await fetch(`${API}/api/run/${sid}`, {method: 'POST', body: f})).json()).events; }
    return JS[sid](S.canvas);   // JavaScript simulation of the original code
  })();
}
async function runSec(el) {
  const sid = S.sid, i = +el.dataset.i, btn = el.querySelector('.btn'), box = el.querySelector('.res'), msg = t => box.innerHTML = `<pre class="out">${t}</pre>`;
  btn.disabled = true; btn.textContent = 'Running...'; msg('Running the original code...');
  try {
    const ev = (await execute(sid, msg)).filter(e => e.sec !== undefined ? e.sec === i : secOf(e.line) === i);
    if (sid !== S.sid || !el.isConnected) return;
    const T = ev.filter(e => e.type === 'print').map(e => e.text).join('');
    box.innerHTML = [...(T ? [{type: 'print', text: T}] : []), ...ev.filter(e => e.type !== 'print').sort((x, y) => (x.line || 0) - (y.line || 0))].map(e => e.type === 'var' ? `<figure class="${e.shape ? '' : 'wide'}"><img src="${imgSrc(e.img)}"><figcaption>${e.name}${e.shape ? ' &middot; ' + e.shape : ''}</figcaption></figure>` : e.type === 'fig' ? `<img src="${imgSrc(e.img)}">` : `<pre class="out wide ${e.type === 'error' ? 'err' : ''}">${esc(e.text)}</pre>`).join('') || '<pre class="out">This section has no visible output.</pre>';
  } catch (e) { delete S.cache[sid]; msg('Error: ' + e); }
  btn.disabled = false; btn.textContent = 'Run again';
}
$('#tabs').innerHTML = SES.map(([id, n], k) => `<button data-s="${id}" class="${k ? '' : 'on'}"><b>${id}</b>${n}</button>`).join('');
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b)); S.sid = b.dataset.s; show(); };
$('#out').onclick = e => { const b = e.target.closest('.sec .btn'); if (b) runSec(b.closest('.sec')); };
$('#all').onclick = async () => { for (const b of document.querySelectorAll('.sec .btn')) { b.click(); await new Promise(r => setTimeout(r, 50)); } };
$('#pick').onchange = e => e.target.files[0] && setImage(URL.createObjectURL(e.target.files[0]));
$('#sample').onclick = sample;
const dz = $('#drop'); dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over');
dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); const f = e.dataTransfer.files[0]; f && f.type.startsWith('image/') && setImage(URL.createObjectURL(f)); };
ping(); sample();
