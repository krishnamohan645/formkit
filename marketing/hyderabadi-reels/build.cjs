// Builds one HyperFrames project per reel: node build.cjs <voice-dir> <projects-dir> <gsap.min.js>
const fs = require("fs"), path = require("path");
const [voiceDir, outDir, gsap] = process.argv.slice(2);
const INK = "#1b1a17", END = 2.8;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const R = (x, y, w, h, f, r = 0, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" opacity="${o}"/>`;
const C = (x, y, r, f, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" opacity="${o}"/>`;

const BG = {
  cafe: () => R(0, 0, 1080, 1920, "#1f6f5c") + R(0, 1180, 1080, 740, "#e9dcc0") +
    Array.from({ length: 27 }, (_, i) => R((i % 9) * 120, 1180 + Math.floor(i / 9) * 120, 120, 120, (i + Math.floor(i / 9)) % 2 ? "#d8c49a" : "#f3ead4")).join("") +
    [170, 540, 910].map((x) => `<path d="M${x} 0V150" stroke="${INK}" stroke-width="6"/><path d="M${x - 70} 230Q${x} 90 ${x + 70} 230Z" fill="#f2b134"/>` + C(x, 238, 22, "#fff3c4") + C(x, 250, 150, "#fff3c4", .13)).join("") +
    `<path d="M90 860V640Q180 520 270 640V860Z" fill="#17503f"/><path d="M810 860V640Q900 520 990 640V860Z" fill="#17503f"/>`,
  bedroom: () => R(0, 0, 1080, 1920, "#241a45") + R(90, 330, 330, 420, "#0d1633", 14) + C(310, 440, 48, "#fff1b8") + [[150, 400], [220, 620], [360, 660], [180, 520]].map(([x, y]) => C(x, y, 4, "#fff")).join("") +
    `<path d="M255 330V750M90 540H420" stroke="#4b3a86" stroke-width="12"/>` + R(0, 250, 1080, 10, "#ff4fa3") + R(0, 255, 1080, 130, "#ff4fa3", 0, .12) +
    R(690, 560, 300, 18, "#4b3a86") + [["#ffd43b", 90], ["#4dabf7", 120], ["#ff8787", 75], ["#69db7c", 105]].map(([f, h], i) => R(710 + i * 58, 560 - h, 44, h, f, 4)).join(""),
  shop: () => R(0, 0, 1080, 1920, "#f7c948") + [330, 540, 750, 960].map((y, r) => R(0, y, 1080, 20, "#8d5524") +
    Array.from({ length: 9 }, (_, i) => { const h = 90 + ((i * 37 + r * 53) % 60); return R(18 + i * 118, y - h, 92, h, ["#e03131", "#1971c2", "#2f9e44", "#f1f3f5", "#9c36b5"][(i * 2 + r) % 5], 8); }).join("")).join(""),
  living: () => R(0, 0, 1080, 1920, "#f2d5c4") + R(0, 0, 150, 1920, "#b5533c") + R(930, 0, 150, 1920, "#b5533c") + [40, 95].map((x) => R(x, 0, 12, 1920, "#93402d") + R(930 + x, 0, 12, 1920, "#93402d")).join("") +
    R(390, 400, 300, 230, "#7a4a2b", 8) + R(412, 422, 256, 186, "#a5d8ff") + `<path d="M412 608L500 500L560 560L610 510L668 608Z" fill="#2f9e44"/>` + R(120, 1080, 840, 700, "#2f6f73", 70) + R(60, 1240, 170, 600, "#265b5e", 60) + R(850, 1240, 170, 600, "#265b5e", 60),
  rooftop: () => `<rect width="1080" height="1920" fill="url(#dusk)"/>` + C(860, 620, 80, "#ffe8a3") +
    Array.from({ length: 9 }, (_, i) => { const h = 170 + ((i * 83) % 200); return R(i * 124, 1180 - h, 112, h + 200, "#3a2352") + Array.from({ length: 6 }, (_, k) => R(i * 124 + 22 + (k % 2) * 44, 1205 - h + Math.floor(k / 2) * 52, 22, 28, (i + k) % 3 ? "#ffd166" : "#5b3b7a")).join(""); }).join("") +
    `<g fill="#241238">` + R(395, 850, 290, 330, "#241238") + [380, 480 + 60, 660].filter((x) => x !== 540).map((x) => R(x, 640, 40, 540, "#241238") + `<path d="M${x - 8} 645Q${x + 20} 570 ${x + 48} 645Z"/>` + R(x - 8, 740, 56, 12, "#241238")).join("") + `</g><path d="M455 1180V1010Q540 890 625 1010V1180Z" fill="#c9506b"/>` +
    `<path d="M0 270Q270 370 540 270T1080 270" stroke="${INK}" stroke-width="5" fill="none"/>` + Array.from({ length: 12 }, (_, i) => C(45 + i * 90, 282 + Math.sin(i * 1.05) * 38 + 18, 11, "#ffe066")).join("") + R(0, 1330, 1080, 590, "#6b3f5e"),
};

const HAIR = {
  short: `<path d="M-128 -20Q-140 -160 0 -168Q140 -160 128 -20Q112 -80 70 -96Q-10 -70 -80 -100Q-116 -76 -128 -20Z" fill="${INK}"/>`,
  grey: `<path d="M-130 0Q-150 -110 -80 -140Q0 -168 80 -140Q150 -110 130 0Q112 -70 84 -104Q0 -128 -84 -104Q-112 -70 -130 0Z" fill="#a9a59b"/>`,
  curly: [-110, -72, -26, 26, 72, 110].map((x, i) => C(x, [-62, -112, -138, -138, -112, -62][i], 46, INK)).join(""),
  long: `<path d="M-132 -10Q-140 -166 0 -170Q140 -166 132 -10Q112 -66 60 -104Q-40 -60 -100 -78Q-126 -50 -132 -10Z" fill="${INK}"/>`,
  dupatta: `<path d="M-134 20Q-150 -174 0 -180Q150 -174 134 20Q124 -90 0 -118Q-124 -90 -134 20Z" fill="#f783ac"/><path d="M-112 -60Q0 -160 112 -60Q60 -112 0 -114Q-60 -112 -112 -60Z" fill="#57534a"/>`,
};
const back = (h) => h === "long" ? `<path d="M-142 -30Q-150 -170 0 -172Q150 -170 142 -30L168 300H-168Z" fill="${INK}"/>` : h === "dupatta" ? `<path d="M-150 -30Q-150 -186 0 -190Q150 -186 150 -30L230 420H-230Z" fill="#e64980"/>` : "";

function person(k, p) {
  const facing = p.x < 540 ? 14 : p.x > 540 ? -14 : 0;
  return `<g transform="translate(${p.x} 1085)"><g id="body-${k}">
    ${back(p.hair)}
    <path d="M-235 900V330Q-225 205 -95 180H95Q225 205 235 330V900Z" fill="${p.shirt}" stroke="${INK}" stroke-width="7"/>
    <path d="M-48 100H48V195Q0 240 -48 195Z" fill="${p.skin}"/><path d="M-48 125Q0 165 48 125V145Q0 185 -48 145Z" fill="#000" opacity=".15"/>
    <g id="head-${k}">
      ${C(-126, 8, 26, p.skin)}${C(126, 8, 26, p.skin)}
      <path d="M-126 -30Q-126 -150 0 -150Q126 -150 126 -30Q126 140 0 146Q-126 140 -126 -30Z" fill="${p.skin}"/>
      ${p.beard ? `<path d="M-126 0Q-122 146 0 152Q122 146 126 0Q104 44 62 42Q0 26 -62 42Q-104 44 -126 0Z" fill="${INK}"/>` : ""}
      ${HAIR[p.hair]}
      <g transform="translate(${facing} 0)">
        <g id="eyes-${k}">${[-46, 46].map((x) => `<ellipse cx="${x}" cy="-18" rx="23" ry="25" fill="#fff"/>` + C(x + facing / 2, -16, 12, INK) + C(x + facing / 2 + 4, -21, 4, "#fff")).join("")}</g>
        <g id="brows-${k}" stroke="${p.hair === "grey" ? "#a9a59b" : INK}" stroke-width="11" stroke-linecap="round" fill="none"><path d="M-72 -58Q-46 -74 -22 -60M22 -60Q46 -74 72 -58"/></g>
        ${p.glasses ? `<g fill="none" stroke="${INK}" stroke-width="7"><rect x="-84" y="-50" width="72" height="64" rx="22"/><rect x="12" y="-50" width="72" height="64" rx="22"/><path d="M-12 -22H12"/></g>` : ""}
        <path d="M0 0Q18 32 -4 36" stroke="#000" stroke-opacity=".35" stroke-width="7" fill="none" stroke-linecap="round"/>
        <g transform="translate(0 78)"><path d="M-30 0Q0 14 30 0" stroke="#7a2e22" stroke-width="8" fill="none" stroke-linecap="round"/>
          <g id="mouth-${k}"><ellipse rx="36" ry="30" fill="#5c1a15"/><path d="M-26 -18Q0 -30 26 -18L22 -9H-22Z" fill="#fff"/><ellipse cy="16" rx="18" ry="9" fill="#e2615a"/></g></g>
        ${p.stache ? `<path d="M0 50Q-34 36 -66 62Q-30 72 0 60Q30 72 66 62Q34 36 0 50Z" fill="${p.hair === "grey" ? "#a9a59b" : INK}"/>` : ""}
      </g>
    </g></g></g>`;
}
const glass = (x, y) => `<path d="M${x - 34} ${y - 90}H${x + 34}L${x + 26} ${y}H${x - 26}Z" fill="#b5651d" stroke="${INK}" stroke-width="5"/><path d="M${x - 34} ${y - 90}H${x + 34}L${x + 32} ${y - 70}H${x - 32}Z" fill="#f3d9b1"/>`;
const laptop = (x) => `<path d="M${x - 135} 1455H${x + 135}L${x + 150} 1640H${x - 150}Z" fill="#ced4da" stroke="${INK}" stroke-width="6"/>` + C(x, 1550, 17, "#868e96");
const FRONT = {
  cafe: laptop(775) + R(0, 1630, 1080, 290, "#f8f9fa") + R(0, 1630, 1080, 26, "#adb5bd") + glass(330, 1690) + glass(500, 1700) + [160, 215].map((x) => `<ellipse cx="${x}" cy="1700" rx="42" ry="16" fill="#d9a05b" stroke="${INK}" stroke-width="4"/>`).join(""),
  bedroom: laptop(540) + R(0, 1630, 1080, 290, "#5b4636") + glass(850, 1700),
  shop: R(0, 1560, 1080, 360, "#8d5524") + R(0, 1560, 1080, 30, "#c68642") + R(690, 1480, 170, 90, "#212529", 12),
  living: `<g transform="rotate(-8 300 1480)">` + R(240, 1390, 120, 200, "#212529", 18) + R(250, 1405, 100, 170, "#a5d8ff", 8) + `</g>`,
  rooftop: laptop(775) + R(0, 1630, 1080, 290, "#a4552f") + Array.from({ length: 7 }, (_, i) => R(i * 160, 1630, 8, 290, "#7c3d20")).join("") + glass(300, 1690),
};

for (const r of JSON.parse(fs.readFileSync(path.join(__dirname, "reels.json"), "utf8"))) {
  const tf = path.join(voiceDir, r.id + ".json");
  if (!fs.existsSync(tf)) continue;
  const timing = JSON.parse(fs.readFileSync(tf, "utf8")), last = timing.at(-1), talk = +(last.start + last.dur + .5).toFixed(2), total = +(talk + END).toFixed(2);
  // Two caption lines at most: long sentences are split at the middle word.
  const caps = timing.flatMap((t, i) => {
    const words = r.lines[i][2].split(" "), parts = words.length > 6 ? [words.slice(0, Math.ceil(words.length / 2)), words.slice(Math.ceil(words.length / 2))] : [words];
    let at = t.start;
    return parts.map((w) => { const d = t.dur * w.join("").length / words.join("").length; const c = { text: w.join(" "), start: +at.toFixed(3), dur: +(d - .02).toFixed(3), who: t.who }; at += d; return c; });
  });
  const card = r.card.kind === "captcha"
    ? `<b>${esc(r.card.title)}</b><div class="grid">${Array.from({ length: 6 }, (_, i) => `<i style="background:${["#74c0fc", "#8ce99a", "#ffd43b", "#ced4da", "#ffa94d", "#b197fc"][i]}">${i % 4 ? "" : '<u></u>'}</i>`).join("")}</div>`
    : `<b>${esc(r.card.title)}</b><strong>${esc(r.card.big)}</strong><span>${esc(r.card.sub)}</span>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${r.id}</title><script src="assets/gsap.min.js"></script><style>
*{margin:0;box-sizing:border-box}body{background:#000}#root{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Poppins;color:${INK}}
#stage{position:absolute;inset:0}#stage svg{position:absolute;inset:0;width:1080px;height:1920px}
#hook{position:absolute;left:120px;width:660px;top:292px;height:150px;display:flex;align-items:center;justify-content:center}
#hook p{background:#ffe066;border:6px solid ${INK};border-radius:20px;padding:14px 26px;font-weight:900;font-size:46px;line-height:1.12;text-align:center}
#card{position:absolute;left:210px;width:480px;top:460px}
#card>div{background:#fff;border:6px solid ${INK};border-radius:26px;padding:18px 26px;text-align:center}
#card b{display:block;font-size:30px}#card strong{display:block;font-size:84px;font-weight:900;line-height:1.08}#card span{font-size:28px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.grid i{height:68px;border-radius:8px;display:flex;align-items:center;justify-content:center}.grid u{width:18px;height:46px;border-radius:9px;background:linear-gradient(#e03131 33%,#fab005 33% 66%,#2f9e44 66%)}
.cap{position:absolute;left:120px;width:660px;top:715px;height:170px;display:flex;align-items:center;justify-content:center}
.cap p{font-weight:900;font-size:50px;line-height:1.16;text-align:center;color:#fff;-webkit-text-stroke:14px ${INK};paint-order:stroke fill}.cap.b p{color:#ffe066}
#end{position:absolute;inset:0;background:#ffe066}#end>div{position:absolute;left:120px;width:660px;top:520px;text-align:center}
#end p{font-weight:900;font-size:62px;line-height:1.15}#end em{display:inline-block;font-style:normal;font-weight:700;font-size:44px;background:${INK};color:#fff;border-radius:16px;padding:14px 30px;margin-top:44px}
</style></head><body><div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="1080" data-height="1920">
<div id="stage"><svg viewBox="0 0 1080 1920"><defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b1f5b"/><stop offset=".45" stop-color="#e8647c"/><stop offset=".7" stop-color="#ffb26b"/></linearGradient></defs>${BG[r.bg]()}${Object.entries(r.cast).map(([k, p]) => person(k, p)).join("")}${FRONT[r.bg]}</svg></div>
<div id="hook" class="clip" data-start="0" data-duration="${talk}" data-track-index="1"><p>${esc(r.hook)}</p></div>
<div id="card" class="clip" data-start="0" data-duration="${talk}" data-track-index="2"><div id="card-in">${card}</div></div>
${caps.map((c, i) => `<div id="cap-${i}" class="clip cap ${c.who}" data-start="${c.start}" data-duration="${c.dur}" data-track-index="3"><p id="cap-p-${i}">${esc(c.text)}</p></div>`).join("\n")}
<div id="end" class="clip" data-start="${talk}" data-duration="${END}" data-track-index="4"><div id="end-in">${r.end.map((l) => `<p>${esc(l)}</p>`).join("")}<em>getformkit.com</em></div></div>
<audio id="voice" src="assets/voice.wav" data-start="0" data-duration="${talk}" data-track-index="5" data-volume="1"></audio>
</div><script>
const tl=gsap.timeline({paused:true}),T=${JSON.stringify(timing)},X=${JSON.stringify(Object.fromEntries(Object.entries(r.cast).map(([k, p]) => [k, p.x])))},caps=${JSON.stringify(caps.map((c) => c.start))};
for(const k in X){tl.set("#mouth-"+k,{scaleY:0,opacity:0,transformOrigin:"50% 50%"},0);
 tl.to("#body-"+k,{y:7,duration:1.1,repeat:Math.ceil(${talk}/1.1),yoyo:true,ease:"sine.inOut"},0);
 for(let b=k==="a"?1.1:1.9;b<${talk};b+=2.7)tl.to("#eyes-"+k,{scaleY:.08,transformOrigin:"50% 50%",duration:.07,repeat:1,yoyo:true},b)}
for(const l of T){const m="#mouth-"+l.who;
 l.mouth.forEach((v,i)=>tl.set(m,{scaleY:v<.12?0:.25+v*.95,opacity:v<.12?0:1},l.start+i/15));tl.set(m,{scaleY:0,opacity:0},l.start+l.dur);
 tl.to("#head-"+l.who,{rotation:X[l.who]<=540?5:-5,transformOrigin:"50% 90%",duration:.22,ease:"back.out(2)"},l.start);tl.to("#head-"+l.who,{rotation:0,duration:.25},l.start+l.dur);
 tl.to("#brows-"+l.who,{y:-13,duration:.15},l.start);tl.to("#brows-"+l.who,{y:0,duration:.2},l.start+l.dur*.6);
 tl.to("#stage",{scale:1.1,transformOrigin:X[l.who]+"px 1100px",duration:.3,ease:"power3.out"},l.start);tl.to("#stage",{scale:1,duration:.25,ease:"power2.out"},l.start+l.dur-.02)}
tl.fromTo("#card-in",{scale:.9,rotation:-3},{scale:1,rotation:-1,duration:.45,ease:"back.out(3)"},.15);
caps.forEach((s,i)=>tl.fromTo("#cap-p-"+i,{scale:.8},{scale:1,duration:.16,ease:"back.out(2.5)"},s));
tl.fromTo("#end-in",{y:60,scale:.92},{y:0,scale:1,duration:.4,ease:"back.out(1.8)"},${talk});
window.__timelines=window.__timelines||{};window.__timelines["main"]=tl;
</script></body></html>`;
  const dir = path.join(outDir, r.id); fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  fs.copyFileSync(gsap, path.join(dir, "assets/gsap.min.js"));
  fs.copyFileSync(path.join(voiceDir, r.id + ".wav"), path.join(dir, "assets/voice.wav"));
  console.log(r.id, total + "s");
}
