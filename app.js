"use strict";
const $ = id => document.getElementById(id);
// Đường cao độ của 4 thanh, vẽ trên thang 5 bậc (cao ở trên)
const CONTOUR = {
  1: "M8 10H92",
  2: "M8 52C40 48 68 34 92 10",
  3: "M8 68C28 92 52 100 64 86C74 74 84 54 92 40",
  4: "M8 10C42 18 68 50 92 90"
};
const path = t => `<path class="contour" pathLength="1" d="${CONTOUR[t]}"/>`;
const svg = (t, staff) => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${
  staff ? [10, 30, 50, 70, 90].map(y => `<path class="staff" d="M0 ${y}H100"/>`).join("") : ""}${path(t)}</svg>`;

/* ---------- Giọng đọc của trình duyệt ---------- */
let voice = null;
const synth = window.speechSynthesis;
function findVoice() {
  if (!synth) return;
  const all = synth.getVoices().filter(v => /^(zh|cmn)[-_](CN|Hans)/i.test(v.lang));
  voice = all.find(v => /tingting|xiaoxiao|google/i.test(v.name)) || all[0] || null;
  if (voice) $("voiceNote").hidden = true;
}
function noVoice() {
  $("voiceNote").textContent = "Thiết bị này chưa có giọng đọc tiếng Trung. Hãy cài giọng “Tiếng Trung (Trung Quốc)” trong phần cài đặt ngôn ngữ, rồi tải lại trang.";
  $("voiceNote").hidden = false;
}
if (synth) { findVoice(); synth.addEventListener?.("voiceschanged", findVoice); }
setTimeout(() => { if (!voice) noVoice(); }, 2500);
function speak(text, rate = 0.75) {
  if (!synth) return noVoice();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN"; u.rate = rate;
  if (voice) u.voice = voice;
  synth.speak(u);
}

/* ---------- Câu như giai điệu ---------- */
const LINE = [["你", "ní", 2], ["好", "hǎo", 3], ["我", "wǒ", 3], ["是", "shì", 4], ["越", "yuè", 4], ["南", "nán", 2], ["人", "rén", 2]];
$("score").innerHTML = LINE.map(([h, p, t]) =>
  `<button class="note" aria-label="Nghe ${p}">${svg(t, true)}<b lang="zh-CN">${h}</b><small>${p}</small></button>`).join("");
const notes = [...$("score").children];
let timers = [];
function light(i) { notes.forEach((n, k) => n.classList.toggle("on", k === i)); }
function stopLine() { timers.forEach(clearTimeout); timers = []; }
notes.forEach((n, i) => n.onclick = () => {
  stopLine(); light(-1); void n.offsetWidth; light(i); speak(LINE[i][0]);
  timers = [setTimeout(() => light(-1), 1100)];
});
$("playAll").onclick = () => {
  stopLine(); speak("你好，我是越南人。", 0.7);
  timers = LINE.map((_, i) => setTimeout(() => light(i), i * 420 + (i > 1 ? 350 : 0)));
  timers.push(setTimeout(() => light(-1), 3700));
};

/* ---------- Bốn thanh ---------- */
const TONES = [
  [1, "mā", "妈", "mẹ", "Cao và giữ đều, cao hơn thanh ngang tiếng Việt."],
  [2, "má", "麻", "cây gai", "Đi lên, gần giống dấu sắc."],
  [3, "mǎ", "马", "ngựa", "Xuống thấp rồi hơi lên, gần giống dấu hỏi giọng Bắc."],
  [4, "mà", "骂", "mắng", "Rơi mạnh từ cao xuống thấp. Không phải dấu huyền hay nặng."]
];
$("tones").innerHTML = TONES.map(([t, p, h, m, d]) =>
  `<button class="tone">Thanh ${t}${svg(t)}<strong>${p}<span lang="zh-CN">${h}</span></strong><p>Nghĩa: ${m}. ${d}</p></button>`).join("");
[...$("tones").children].forEach((b, i) => b.onclick = () => {
  b.classList.remove("on"); void b.offsetWidth; b.classList.add("on"); speak(TONES[i][2]);
});

/* ---------- Luyện tai ---------- */
const EAR = [["妈", "mā", 1], ["麻", "má", 2], ["马", "mǎ", 3], ["骂", "mà", 4], ["八", "bā", 1], ["拔", "bá", 2], ["把", "bǎ", 3], ["爸", "bà", 4], ["七", "qī", 1], ["骑", "qí", 2], ["起", "qǐ", 3], ["气", "qì", 4]];
let cur = null, answered = true, ok = 0, total = 0;
$("earChoices").innerHTML = [1, 2, 3, 4].map(t => `<button disabled>${svg(t)}Thanh ${t}</button>`).join("");
const opts = [...$("earChoices").children];
$("earPlay").onclick = () => {
  if (!answered) return speak(cur[0]);
  let n; do n = EAR[Math.floor(Math.random() * EAR.length)]; while (n === cur);
  cur = n; answered = false;
  opts.forEach(b => { b.disabled = false; b.className = ""; });
  $("earPlay").textContent = "Nghe lại";
  $("earResult").textContent = "Bạn nghe thấy thanh nào?";
  speak(cur[0]);
};
opts.forEach((b, i) => b.onclick = () => {
  const right = i + 1 === cur[2];
  answered = true; total++; if (right) ok++;
  opts.forEach(x => x.disabled = true);
  opts[cur[2] - 1].className = "right"; if (!right) b.className = "wrong";
  $("earResult").textContent = `${right ? "Đúng rồi" : "Chưa đúng"}: ${cur[1]}, thanh ${cur[2]}. Bạn đúng ${ok}/${total} câu.`;
  $("earPlay").textContent = "Nghe âm mới";
  if (!right) speak(cur[0]);
});

/* ---------- Bài 1 ---------- */
const WORDS = [
  { h: "你好", p: "nǐ hǎo", m: "xin chào", hv: "nhĩ hảo", tip: "Hai thanh 3 đi liền: đọc thành ní hǎo." },
  { h: "我", p: "wǒ", m: "tôi", hv: "ngã" },
  { h: "是", p: "shì", m: "là", hv: "thị", tip: "Cong lưỡi, giọng rơi mạnh." },
  { h: "越南人", p: "Yuènán rén", m: "người Việt Nam", hv: "Việt Nam nhân" },
  { h: "学生", p: "xuésheng", m: "học sinh", hv: "học sinh" },
  { h: "谢谢", p: "xièxie", m: "cảm ơn", hv: "tạ tạ", tip: "Chữ thứ hai đọc nhẹ và ngắn." },
  { h: "再见", p: "zàijiàn", m: "tạm biệt", hv: "tái kiến" }
];
$("words").innerHTML = WORDS.map(w =>
  `<button class="word" aria-pressed="false"><b lang="zh-CN">${w.h}</b><span>${w.p}</span><span>${w.m}</span></button>`).join("");
const wordBtns = [...$("words").children];
let sel = 0, writers = [], run = 0;
function pick(i, sound) {
  sel = i; const w = WORDS[i];
  wordBtns.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
  $("dPy").textContent = w.p; $("dMean").textContent = `${w.m} (Hán Việt: ${w.hv})`; $("dTip").textContent = w.tip || "";
  build(); if (sound) speak(w.h);
}
function build() {
  run++; writers = []; $("writer").innerHTML = ""; $("dStatus").textContent = "";
  const chars = [...WORDS[sel].h];
  const cells = chars.map(() => { const c = document.createElement("div"); c.className = "cell"; c.lang = "zh-CN"; $("writer").append(c); return c; });
  cells.forEach((c, i) => {
    c.setAttribute("role", "img"); c.setAttribute("aria-label", chars[i]);
    if (!window.HanziWriter) { c.textContent = chars[i]; return; }
    const s = c.clientWidth - 2;
    writers.push(HanziWriter.create(c, chars[i], {
      width: s, height: s, padding: s * .08, strokeColor: "#1736a3", outlineColor: "#c9d8f0", drawingColor: "#c8321f", drawingWidth: 14, delayBetweenStrokes: 120,
      onLoadCharDataError: () => { c.textContent = chars[i]; }
    }));
  });
}
async function draw() {
  build(); const r = run;
  if (!writers.length) $("dStatus").textContent = "Cần có mạng để xem nét chữ.";
  writers.forEach(w => w.hideCharacter({ duration: 0 }));
  for (const w of writers) { if (r !== run) return; await w.animateCharacter(); }
}
async function quiz() {
  build(); const r = run;
  if (!writers.length) { $("dStatus").textContent = "Cần có mạng để tập viết."; return; }
  writers.forEach(w => w.hideCharacter({ duration: 0 }));
  $("dStatus").textContent = "Vẽ từng nét vào ô, từ trái sang phải.";
  let miss = 0;
  for (const w of writers) {
    await new Promise(done => w.quiz({ onComplete: s => { miss += s.totalMistakes; done(); } }));
    if (r !== run) return;
  }
  $("dStatus").textContent = miss ? `Xong, có ${miss} nét phải sửa. Thử lại lần nữa nhé.` : "Viết đúng hết các nét!";
}
wordBtns.forEach((b, i) => b.onclick = () => { pick(i, true); });
$("dPlay").onclick = () => speak(WORDS[sel].h);
$("dDraw").onclick = draw; $("dQuiz").onclick = quiz;
pick(0);

/* ---------- Ôn giãn cách ---------- */
const CARDS = [...WORDS, { h: "你好，我是越南人。", p: "Nǐ hǎo, wǒ shì Yuènán rén.", m: "Xin chào, tôi là người Việt Nam." }, { h: "我是学生。", p: "Wǒ shì xuésheng.", m: "Tôi là học sinh." }];
const GAPS = [1, 3, 7, 14, 30], KEY = "hoc-tieng-trung-v1";
let mem = {};
try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { } };
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const due = () => CARDS.filter(c => !mem[c.h] || mem[c.h].due <= day());
let queue = due();
const forgot = new Set();
function card(open) {
  const el = $("card"), c = queue[0];
  if (!c) {
    const next = CARDS.map(x => mem[x.h].due).sort()[0].split("-").reverse().join("/");
    el.innerHTML = `<div><p class="q">Hôm nay đã ôn xong</p><p class="lead">Thẻ tiếp theo đến hạn ngày ${next}.</p></div><div class="row"><button class="btn line" id="again">Ôn thêm một lượt</button></div>`;
    $("again").onclick = () => { queue = [...CARDS]; extra = true; card(); };
    return;
  }
  el.innerHTML = `<p class="tip">Còn ${queue.length} thẻ</p><div><p class="q">${c.m}</p>${open ? `<p class="a" lang="zh-CN" ${c.h.length > 4 ? 'style="font-size:clamp(1.7rem,5vw,3rem)"' : ""}>${c.h}</p><p class="mean">${c.p}</p>` : `<p class="tip">Tiếng Trung nói thế nào?</p>`}</div>
  <div class="row">${open ? `<button class="btn" id="yes">Tôi nhớ</button><button class="btn line" id="no">Tôi quên</button>` : `<button class="btn" id="flip">Lật thẻ</button>`}</div>`;
  if (!open) { $("flip").onclick = () => { card(true); speak(c.h); $("yes").focus({ preventScroll: true }); }; return; }
  $("yes").onclick = () => grade(true); $("no").onclick = () => grade(false);
}
let extra = false; // lượt ôn thêm không làm đổi lịch
function grade(good) {
  const c = queue.shift();
  if (!good) { queue.push(c); forgot.add(c.h); if (!extra) { mem[c.h] = { step: 0, due: day() }; save(); } }
  else if (!extra) {
    const step = forgot.has(c.h) ? 0 : mem[c.h]?.step ?? 0;
    mem[c.h] = { step: Math.min(step + 1, GAPS.length - 1), due: day(GAPS[step]) };
    forgot.delete(c.h); save();
  }
  if (!queue.length) { extra = false; forgot.clear(); }
  card(); $("flip")?.focus({ preventScroll: true });
}
card();
