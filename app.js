"use strict";
const $ = id => document.getElementById(id);
const app = $("app");
const zh = (s, tag = "span") => `<${tag} lang="zh-CN">${s}</${tag}>`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Đường cao độ của 4 thanh ---------- */
const CONTOUR = { 1: "M8 10H92", 2: "M8 52C40 48 68 34 92 10", 3: "M8 68C28 92 52 100 64 86C74 74 84 54 92 40", 4: "M8 10C42 18 68 50 92 90" };
const svg = (t, staff) => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${
  staff ? [10, 30, 50, 70, 90].map(y => `<path class="staff" d="M0 ${y}H100"/>`).join("") : ""}<path class="contour" pathLength="1" d="${CONTOUR[t]}"/></svg>`;

/* ---------- Giọng đọc ---------- */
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
  u.lang = "zh-CN"; u.rate = rate; if (voice) u.voice = voice;
  synth.speak(u);
}
// Mọi nút có data-say đều phát âm
document.addEventListener("click", e => { const b = e.target.closest("[data-say]"); if (b) speak(b.dataset.say); });

/* ---------- Lưu tiến độ ---------- */
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const KEY = "hoc-tieng-trung-v1", LKEY = "hoc-tieng-trung-bai";
const GAPS = [1, 3, 7, 14, 30], PASS = 80;
let mem = load(KEY), scores = load(LKEY); // scores: {số bài: % cao nhất}
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const cards = () => LESSONS.filter(l => l.n === 1 || scores[l.n] !== undefined)
  .flatMap(l => [...l.words, ...l.patterns.flatMap(p => p.ex)]);
const due = () => cards().filter(c => !mem[c.h] || mem[c.h].due <= day());
const passed = n => (scores[n] ?? -1) >= PASS;
const nextLesson = () => LESSONS.find(l => !passed(l.n));

/* ---------- Trang chủ ---------- */
const LINE = [["你", "ní", 2], ["好", "hǎo", 3], ["我", "wǒ", 3], ["是", "shì", 4], ["越", "yuè", 4], ["南", "nán", 2], ["人", "rén", 2]];
let timers = [];
const stopLine = () => { timers.forEach(clearTimeout); timers = []; };
function home() {
  const n = due().length, l = nextLesson();
  app.innerHTML = `<section class="hero"><div class="hero-head"><h1>Mỗi câu tiếng Trung là một giai điệu</h1>
    <p>${LESSONS.length} bài cho người Việt mới bắt đầu. Bấm vào từng chữ để nghe.</p></div>
    <div class="score" id="score">${LINE.map(([h, p, t]) => `<button class="note" aria-label="Nghe ${p}">${svg(t, true)}${zh(h, "b")}<small>${p}</small></button>`).join("")}</div>
    <div class="score-foot"><button class="btn line" id="playAll">Phát cả câu</button><p>Xin chào, tôi là người Việt Nam.</p></div></section>
  <section class="flush"><h2>Hôm nay học gì?</h2><p class="lead">Làm lần lượt từ trên xuống. Ngày bận thì chỉ cần việc đầu tiên.</p>
  <ol class="today">
    <li><a href="#/on"><b>Ôn thẻ</b><span>${n ? `${n} thẻ đang chờ` : "Đã ôn xong hôm nay"}</span><i>${n ? "Ôn ngay" : "Xem lại"}</i></a></li>
    <li><a href="${l ? `#/bai/${l.n}` : "#/bai"}"><b>${l ? `Bài ${l.n}` : "Bài học"}</b><span>${l ? l.title : `Bạn đã qua cả ${LESSONS.length} bài`}</span><i>${l ? "Vào học" : "Học lại"}</i></a></li>
    <li><a href="#/thanh"><b>Luyện tai</b><span>10 câu nghe và chọn thanh</span><i>Luyện nghe</i></a></li>
  </ol></section>`;
  const notes = [...$("score").children];
  const light = i => notes.forEach((x, k) => x.classList.toggle("on", k === i));
  notes.forEach((b, i) => b.onclick = () => { stopLine(); light(-1); void b.offsetWidth; light(i); speak(LINE[i][0]); timers = [setTimeout(() => light(-1), 1100)]; });
  $("playAll").onclick = () => {
    stopLine(); speak("你好，我是越南人。", 0.7);
    timers = LINE.map((_, i) => setTimeout(() => light(i), i * 420 + (i > 1 ? 350 : 0)));
    timers.push(setTimeout(() => light(-1), 3700));
  };
}

/* ---------- Thanh điệu ---------- */
const TONES = [
  [1, "mā", "妈", "mẹ", "Cao và giữ đều, cao hơn thanh ngang tiếng Việt."],
  [2, "má", "麻", "cây gai", "Đi lên, gần giống dấu sắc."],
  [3, "mǎ", "马", "ngựa", "Xuống thấp rồi hơi lên, gần giống dấu hỏi giọng Bắc."],
  [4, "mà", "骂", "mắng", "Rơi mạnh từ cao xuống thấp. Không phải dấu huyền hay nặng."]
];
const EAR = [["妈", "mā", 1], ["麻", "má", 2], ["马", "mǎ", 3], ["骂", "mà", 4], ["八", "bā", 1], ["拔", "bá", 2], ["把", "bǎ", 3], ["爸", "bà", 4], ["七", "qī", 1], ["骑", "qí", 2], ["起", "qǐ", 3], ["气", "qì", 4]];
function tones() {
  app.innerHTML = `<section><h1 class="h2">Bốn thanh, bốn đường nét</h1><p class="lead">Dấu trên pinyin không đọc như dấu tiếng Việt. Hãy nhìn đường đi của giọng, bấm để nghe.</p>
  <div class="tones">${TONES.map(([t, p, h, m, d]) => `<button class="tone" data-say="${h}">Thanh ${t}${svg(t)}<strong>${p}${zh(h)}</strong><p>Nghĩa: ${m}. ${d}</p></button>`).join("")}</div>
  <h2 class="gap">Ba quy tắc đổi thanh</h2>
  <ul class="rules">
    <li><button class="say" data-say="你好">${zh("你好", "b")}<span>nǐ hǎo → ní hǎo</span></button><p>Hai thanh 3 đi liền: chữ đầu đọc thành thanh 2.</p></li>
    <li><button class="say" data-say="不是">${zh("不是", "b")}<span>bù shì → bú shì</span></button><p>不 đứng trước thanh 4: đọc thành thanh 2.</p></li>
    <li><button class="say" data-say="一个">${zh("一个", "b")}<span>yī gè → yí ge</span></button><p>一 đọc thanh 2 trước thanh 4, đọc thanh 4 trước các thanh còn lại. Khi đếm số thì giữ thanh 1.</p></li>
  </ul>
  <div class="ear"><div><h2 class="h3">Luyện tai</h2><p>Nghe một âm, chọn thanh bạn nghe được. Mỗi ngày 10 câu.</p><button class="btn light" id="earPlay">Nghe âm mới</button></div>
  <div><div class="choices" id="earChoices" role="group" aria-label="Chọn thanh">${[1, 2, 3, 4].map(t => `<button disabled>${svg(t)}Thanh ${t}</button>`).join("")}</div>
  <p class="result" id="earResult" role="status">Bấm “Nghe âm mới” để bắt đầu.</p></div></div></section>`;
  let cur = null, answered = true, ok = 0, total = 0;
  const opts = [...$("earChoices").children];
  $("earPlay").onclick = () => {
    if (!answered) return speak(cur[0]);
    let n; do n = EAR[Math.floor(Math.random() * EAR.length)]; while (n === cur);
    cur = n; answered = false;
    opts.forEach(b => { b.disabled = false; b.className = ""; });
    $("earPlay").textContent = "Nghe lại"; $("earResult").textContent = "Bạn nghe thấy thanh nào?"; speak(cur[0]);
  };
  opts.forEach((b, i) => b.onclick = () => {
    const right = i + 1 === cur[2];
    answered = true; total++; if (right) ok++;
    opts.forEach(x => x.disabled = true); opts[cur[2] - 1].className = "right"; if (!right) b.className = "wrong";
    $("earResult").textContent = `${right ? "Đúng rồi" : "Chưa đúng"}: ${cur[1]}, thanh ${cur[2]}. Bạn đúng ${ok}/${total} câu.`;
    $("earPlay").textContent = "Nghe âm mới"; if (!right) speak(cur[0]);
  });
}

/* ---------- Danh sách bài ---------- */
const UNITS = [["Phần 1: Nền tảng", 1, 10], ["Phần 2: Đời sống hằng ngày", 11, 20], ["Phần 3: Trò chuyện dài hơn", 21, 30], ["Phần 4: Tình huống thực tế", 31, 40]];
const VIEWS = [["", "Theo thứ tự"], ["chu-de", "Theo chủ đề"], ["dang-bai", "Theo dạng bài"]];
function lessonList(view = "") {
  const done = LESSONS.filter(l => passed(l.n)).length, next = nextLesson(), pick = ns => ns.map(n => LESSONS[n - 1]);
  const groups = view === "chu-de" ? TOPICS.map(([name, ns]) => [name, "", pick(ns)])
    : view === "dang-bai" ? TYPES.map(([name, note, ns]) => [name, note, pick(ns)])
    : UNITS.map(([name, from, to]) => [name, "", LESSONS.slice(from - 1, to)]);
  const row = l => `<li><a href="#/bai/${l.n}" class="${l === next ? "next" : ""}"><b>${l.n}</b><div><strong>${l.title}</strong><span>${l.goal}. ${l.words.length} từ.</span><small>${[view !== "chu-de" && l.topic, view !== "dang-bai" && l.type].filter(Boolean).join(" · ")}</small></div>
  <i>${passed(l.n) ? `Đã qua, ${scores[l.n]}%` : scores[l.n] !== undefined ? `Cao nhất ${scores[l.n]}%` : l === next ? "Học tiếp" : ""}</i></a></li>`;
  app.innerHTML = `<section><h1 class="h2">Bài học</h1><p class="lead">Mỗi bài có 5 bước. Đạt ${PASS}% ở bước kiểm tra là qua bài. Bạn đã qua ${done}/${LESSONS.length} bài.</p>
  <nav class="views" aria-label="Cách sắp xếp">${VIEWS.map(([k, name]) => `<a href="#/bai${k && "/" + k}" ${k === view ? 'aria-current="true"' : ""}>${name}</a>`).join("")}</nav>
  ${view ? `<p class="tip">Bài sau dùng lại từ của bài trước. Nếu mới bắt đầu, hãy học theo thứ tự.</p>` : ""}
  ${groups.map(([name, note, ls]) => `<h2 class="h3 unit">${name} <small>${ls.filter(l => passed(l.n)).length}/${ls.length} bài</small></h2>${note ? `<p class="tip">${note}.</p>` : ""}<ol class="list">${ls.map(row).join("")}</ol>`).join("")}</section>`;
}

/* ---------- Một bài học ---------- */
const STEPS = ["Từ mới", "Mẫu câu", "Hội thoại", "Tập viết", "Kiểm tra"];
function lesson(n, s) {
  const l = LESSONS[n - 1];
  app.innerHTML = `<section class="lesson"><p class="crumb"><a href="#/bai">Bài học</a> / Bài ${n}</p><h1 class="h2">${l.title}</h1><p class="lead">${l.goal}.</p><p class="tip meta"><span>Chủ đề: ${l.topic}</span><span>Dạng bài: ${l.type}</span></p>
  <nav class="steps" aria-label="Các bước">${STEPS.map((x, i) => `<a href="#/bai/${n}/${i + 1}" ${i + 1 === s ? 'aria-current="step"' : ""}><b>${i + 1}</b><span>${x}</span></a>`).join("")}</nav>
  <h2 class="h3">${STEPS[s - 1]}</h2><div id="step"></div>
  <div class="pager">${s > 1 ? `<a class="btn line" href="#/bai/${n}/${s - 1}">Quay lại</a>` : ""}${s < 5 ? `<a class="btn" href="#/bai/${n}/${s + 1}">Tiếp: ${STEPS[s].toLowerCase()}</a>` : ""}</div></section>`;
  [stepWords, stepPatterns, stepDialog, stepWrite, stepQuiz][s - 1](l, $("step"));
}
function stepWords(l, el) {
  el.innerHTML = `<p class="tip">Bấm vào từ để nghe, nhại theo 2–3 lần. Âm Hán Việt giúp bạn nhớ nghĩa.</p>
  <div class="words">${l.words.map(w => `<button class="word" data-say="${w.h}">${zh(w.h, "b")}<span class="wp">${w.p}</span><span class="wm">${w.m}<small>Hán Việt: ${w.hv}</small></span><span class="wt">${w.tip}</span></button>`).join("")}</div>`;
}
const sentence = x => `<button class="say" data-say="${x.h}">${zh(x.h, "b")}<span>${x.p}</span><em>${x.m}</em></button>`;
function stepPatterns(l, el) {
  el.innerHTML = l.patterns.map(p => `<div class="pattern"><div><h3 class="form">${p.form}</h3><p>${p.note}</p></div><div>${p.ex.map(sentence).join("")}</div></div>`).join("");
}
function stepDialog(l, el) {
  el.innerHTML = `<p class="tip">Nghe từng câu, rồi che pinyin và tự đóng vai B.</p><div class="row"><button class="btn line" id="tP" aria-pressed="false">Ẩn pinyin</button><button class="btn line" id="tM" aria-pressed="false">Ẩn nghĩa</button></div>
  <div class="dialog" id="dlg">${l.dialog.map(x => `<div class="turn ${x.who}"><b class="who">${x.who}</b>${sentence(x)}</div>`).join("")}</div>${l.note ? `<p class="tip">${l.note}</p>` : ""}`;
  [["tP", "noP", "pinyin"], ["tM", "noM", "nghĩa"]].forEach(([id, cls, name]) => $(id).onclick = () => {
    const off = $("dlg").classList.toggle(cls); $(id).textContent = `${off ? "Hiện" : "Ẩn"} ${name}`; $(id).setAttribute("aria-pressed", off);
  });
}
function stepWrite(l, el) {
  const chars = [...new Set(l.words.flatMap(w => [...w.h]))];
  el.innerHTML = `<p class="tip">Xem thứ tự nét rồi tự viết. Chỉ cần tập kỹ 2–3 chữ mỗi bài.</p><div class="desk"><div class="cell" id="cell"></div><div>
  <div class="chars" role="group" aria-label="Chọn chữ">${chars.map(c => `<button lang="zh-CN" aria-pressed="false">${c}</button>`).join("")}</div>
  <div class="row"><button class="btn" id="wDraw">Xem viết</button><button class="btn line" id="wQuiz">Tự viết</button></div><p class="tip" id="wStatus" role="status"></p></div></div>`;
  let cur = chars[0], w = null;
  const btns = [...el.querySelectorAll(".chars button")];
  const say = t => { $("wStatus").textContent = t; };
  function build() {
    const c = $("cell"); c.innerHTML = ""; c.lang = "zh-CN"; w = null; say("");
    c.setAttribute("role", "img"); c.setAttribute("aria-label", cur);
    if (!window.HanziWriter) { c.textContent = cur; say("Cần có mạng để xem nét chữ."); return; }
    const s = c.clientWidth;
    w = HanziWriter.create(c, cur, { width: s, height: s, padding: s * .08, strokeColor: "#1736a3", outlineColor: "#c9d8f0", drawingColor: "#c8321f", drawingWidth: 18, delayBetweenStrokes: 140,
      onLoadCharDataError: () => { c.textContent = cur; w = null; say("Chưa tải được nét của chữ này."); } });
  }
  function choose(i) { cur = chars[i]; btns.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); build(); }
  btns.forEach((b, i) => b.onclick = () => { choose(i); speak(cur); });
  $("wDraw").onclick = () => { build(); w?.animateCharacter(); };
  $("wQuiz").onclick = () => {
    build(); if (!w) return;
    w.hideCharacter({ duration: 0 }); say("Vẽ từng nét vào ô. Sai 3 lần thì nét sẽ hiện gợi ý.");
    w.quiz({ onComplete: r => say(r.totalMistakes ? `Xong, sai ${r.totalMistakes} lần. Thử lại lần nữa nhé.` : "Viết đúng hết các nét!") });
  };
  choose(0);
}

/* ---------- Kiểm tra ---------- */
function makeQuiz(l) {
  const pool = LESSONS.slice(0, Math.max(l.n, 2)).flatMap(x => x.words);
  const options = (w, key) => {
    const out = [w];
    for (const x of [...shuffle(l.words), ...shuffle(pool)]) {
      if (out.length === 4) break;
      if (out.every(o => o[key] !== x[key] && o.p !== x.p && o.h !== x.h)) out.push(x);
    }
    return shuffle(out);
  };
  const ws = shuffle(l.words), q = [];
  const take = i => ws[i % ws.length];
  for (let i = 0; i < 3; i++) { const w = take(i); q.push({ type: "pick", ask: `“${w.m}” là từ nào?`, w, opts: options(w, "h"), show: o => zh(o.h) + `<small>${o.p}</small>` }); }
  for (let i = 3; i < 6; i++) { const w = take(i); q.push({ type: "pick", listen: !!voice, ask: voice ? "Bạn nghe thấy từ nào?" : `${zh(w.h)} nghĩa là gì?`, w, opts: options(w, "m"), show: o => o.m }); }
  shuffle(l.patterns.flatMap(p => p.ex).filter(x => x.parts.length > 2)).slice(0, 2).forEach(x => q.push({ type: "order", w: x }));
  return q;
}
function stepQuiz(l, el) {
  const q = makeQuiz(l), wrong = []; let i = 0;
  const kind = x => x.type === "order" ? "Xếp câu" : x.listen ? "Nghe hiểu" : x.ask.startsWith("“") ? "Nhớ từ" : "Hiểu nghĩa";
  const title = () => `<p class="tip">Câu ${i + 1}/${q.length} · Dạng: ${kind(q[i]).toLowerCase()}</p>`;
  function answer(right, w) {
    if (!right) wrong.push(w);
    const fb = $("fb");
    fb.innerHTML = `<p class="${right ? "good" : "bad"}">${right ? "Đúng rồi." : "Chưa đúng."} ${zh(w.h)} (${w.p}): ${w.m}</p><button class="btn" id="go">${i + 1 < q.length ? "Câu tiếp" : "Xem kết quả"}</button>`;
    speak(w.h); $("go").onclick = () => { i++; render(); }; $("go").focus({ preventScroll: true });
  }
  function render() {
    if (i >= q.length) return finish();
    const x = q[i];
    if (x.type === "pick") {
      el.innerHTML = `<div class="quiz">${title()}<p class="ask">${x.ask}</p>${x.listen ? `<button class="btn line" data-say="${x.w.h}">Nghe lại</button>` : ""}
      <div class="opts">${x.opts.map(o => `<button>${x.show(o)}</button>`).join("")}</div><div id="fb" role="status"></div></div>`;
      const bs = [...el.querySelectorAll(".opts button")];
      bs.forEach((b, k) => b.onclick = () => {
        const right = x.opts[k] === x.w;
        bs.forEach((y, j) => { y.disabled = true; if (x.opts[j] === x.w) y.className = "right"; }); if (!right) b.className = "wrong";
        answer(right, x.w);
      });
      if (x.listen) speak(x.w.h);
    } else {
      const parts = shuffle(x.w.parts.map((t, id) => ({ t, id }))), picked = [];
      el.innerHTML = `<div class="quiz">${title()}<p class="ask">Xếp thành câu: “${x.w.m}”</p><div class="slot" id="slot"></div><div class="tiles" id="tiles"></div>
      <button class="btn" id="check" disabled>Kiểm tra</button><div id="fb" role="status"></div></div>`;
      const draw = () => {
        const mk = (p, f) => { const b = document.createElement("button"); b.lang = "zh-CN"; b.textContent = p.t; b.onclick = f; return b; };
        $("slot").replaceChildren(...picked.map((p, k) => mk(p, () => { picked.splice(k, 1); draw(); })));
        $("tiles").replaceChildren(...parts.filter(p => !picked.includes(p)).map(p => mk(p, () => { picked.push(p); draw(); })));
        $("check").disabled = picked.length !== parts.length;
      };
      draw();
      $("check").onclick = () => {
        $("check").remove(); $("slot").querySelectorAll("button").forEach(b => b.disabled = true);
        const s = picked.map(p => p.t).join("");
        answer(s === x.w.parts.join("") || s === x.w.alt, x.w);
      };
    }
  }
  function finish() {
    const pct = Math.round((q.length - wrong.length) / q.length * 100), first = scores[l.n] === undefined && l.n > 1;
    scores[l.n] = Math.max(pct, scores[l.n] ?? 0); store(LKEY, scores);
    const miss = [...new Map(wrong.map(w => [w.h, w])).values()];
    // Từ sai phải ôn lại ngay hôm nay
    miss.forEach(w => { if (mem[w.h]) mem[w.h] = { step: 0, due: day() }; }); store(KEY, mem);
    const ok = pct >= PASS;
    el.innerHTML = `<div class="quiz"><p class="big">${pct}%</p><p class="ask">${ok ? `Bạn đã qua bài ${l.n}` : `Cần ${PASS}% để qua bài. Xem lại từ sai rồi thử lần nữa.`}</p>
    ${miss.length ? `<p class="tip">Cần ôn lại:</p>${miss.map(sentence).join("")}` : ""}${first ? `<p class="tip">Từ và câu của bài này đã được thêm vào mục Ôn thẻ.</p>` : ""}
    <div class="row"><button class="btn ${ok ? "line" : ""}" id="redo">Làm lại</button>${ok ? (l.n < LESSONS.length ? `<a class="btn" href="#/bai/${l.n + 1}">Sang bài ${l.n + 1}</a>` : `<a class="btn" href="#/on">Ôn thẻ</a>`) : `<a class="btn line" href="#/bai/${l.n}/1">Xem lại từ mới</a>`}</div></div>`;
    $("redo").onclick = () => stepQuiz(l, el);
  }
  el.innerHTML = `<div class="quiz"><p class="ask">${q.length} câu: chọn từ, nghe hiểu và xếp câu.</p><p class="tip">Trả lời theo trí nhớ, đừng mở lại bài.</p><button class="btn" id="start">Bắt đầu</button></div>`;
  $("start").onclick = render;
}

/* ---------- Ôn thẻ ---------- */
function review() {
  app.innerHTML = `<section class="wash"><h1 class="h2">Nhớ lại trước, xem sau</h1><p class="lead">Nói to đáp án rồi mới lật thẻ. Thẻ đã nhớ quay lại sau 1, 3, 7, 14, 30 ngày. Làm xong bài kiểm tra nào thì từ của bài đó được thêm vào đây.</p><div class="card" id="card" aria-live="polite"></div></section>`;
  let queue = due(), extra = false; const forgot = new Set();
  function show(open) {
    const el = $("card"), c = queue[0];
    if (!c) {
      const next = cards().map(x => mem[x.h].due).sort()[0].split("-").reverse().join("/");
      el.innerHTML = `<div><p class="q">Hôm nay đã ôn xong</p><p class="mean">Thẻ tiếp theo đến hạn ngày ${next}.</p></div><div class="row"><button class="btn line" id="again">Ôn thêm một lượt</button><a class="btn" href="#/bai">Vào bài học</a></div>`;
      $("again").onclick = () => { queue = shuffle(cards()); extra = true; show(); };
      return;
    }
    el.innerHTML = `<p class="tip">Còn ${queue.length} thẻ</p><div><p class="q">${c.m}</p>${open ? `<p class="a ${c.h.length > 4 ? "long" : ""}" lang="zh-CN">${c.h}</p><p class="mean">${c.p}</p>` : `<p class="tip">Tiếng Trung nói thế nào?</p>`}</div>
    <div class="row">${open ? `<button class="btn" id="yes">Tôi nhớ</button><button class="btn line" id="no">Tôi quên</button>` : `<button class="btn" id="flip">Lật thẻ</button>`}</div>`;
    if (!open) { $("flip").onclick = () => { show(true); speak(c.h); $("yes").focus({ preventScroll: true }); }; return; }
    $("yes").onclick = () => grade(true); $("no").onclick = () => grade(false);
  }
  function grade(good) {
    const c = queue.shift();
    if (!good) { queue.push(c); forgot.add(c.h); if (!extra) { mem[c.h] = { step: 0, due: day() }; store(KEY, mem); } }
    else if (!extra) { // lượt ôn thêm không làm đổi lịch
      const step = forgot.has(c.h) ? 0 : mem[c.h]?.step ?? 0;
      mem[c.h] = { step: Math.min(step + 1, GAPS.length - 1), due: day(GAPS[step]) };
      forgot.delete(c.h); store(KEY, mem);
    }
    if (!queue.length) { extra = false; forgot.clear(); }
    show(); $("flip")?.focus({ preventScroll: true });
  }
  show();
}

/* ---------- Lộ trình ---------- */
function road() {
  const R = [["Phát âm", "Tuần 1–2", "~60 từ", "Đọc pinyin, phân biệt 4 thanh", 3], ["HSK 1", "Tháng 1–2", "300 từ", "Giới thiệu, mua đồ, hỏi giờ", 15], ["HSK 2", "Tháng 3–4", "500 từ", "Hội thoại hằng ngày đơn giản", 25], ["HSK 3", "Tháng 5–8", "1000 từ", "Du lịch, kể chuyện, nhắn tin", 50], ["HSK 4", "Tháng 9–16", "2000 từ", "Trao đổi khá thoải mái", 100]];
  const S = [[10, "Ôn thẻ cũ"], [8, "Nghe, nhại"], [12, "Bài mới"], [8, "Tự đặt câu"], [2, "Chốt"]];
  const total = LESSONS.reduce((a, l) => a + l.words.length, 0);
  app.innerHTML = `<section><h1 class="h2">Đường đi tới 2000 từ</h1><p class="lead">Thời gian là ước lượng khi học khoảng 40 phút mỗi ngày. Số từ cộng dồn theo HSK 3.0 bản 2026. ${LESSONS.length} bài hiện có gồm ${total} từ thông dụng.</p>
  <ol class="road">${R.map(([a, b, c, d, w]) => `<li style="--w:${w}%"><b>${a}</b><span>${b}</span><i>${c}</i><em>${d}</em></li>`).join("")}</ol>
  <h2 class="h3">Một buổi 40 phút</h2><div class="session">${S.map(([m, t]) => `<div style="flex:${Math.max(m, 3)}"><b>${m}′</b>${t}</div>`).join("")}</div><p class="tip">Ngày bận thì chỉ cần ôn thẻ cũ.</p></section>`;
}

/* ---------- Chuyển trang ---------- */
let firstLoad = true;
function route() {
  stopLine(); synth?.cancel();
  const [page, a, b] = location.hash.replace(/^#\/?/, "").split("/");
  const n = Number(a), s = Number(b) || 1;
  if (page === "bai" && LESSONS[n - 1]) lesson(n, Math.min(Math.max(s, 1), 5));
  else if (page === "bai" || page === "bai1") lessonList(VIEWS.some(v => v[0] === a) ? a : "");
  else if (page === "thanh") tones();
  else if (page === "on") review();
  else if (page === "lotrinh") road();
  else home();
  document.querySelectorAll(".nav nav a").forEach(x => x.hash === `#/${page}` ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
  const h = app.querySelector("h1").textContent;
  document.title = page ? `${h} | Học tiếng Trung` : "Học tiếng Trung từ số 0";
  scrollTo(0, 0); if (!firstLoad) app.focus({ preventScroll: true }); firstLoad = false;
}
addEventListener("hashchange", route);
route();
