const lab = $("#lab");
let growth = 0;
let labTab = "compare",
  pair = [11, 13],
  sourceId = -1,
  labX = 0.32,
  labY = -0.28,
  shared = true,
  labFrame,
  labTime,
  labSpin = false,
  running = false,
  hits = 0,
  rate = 1,
  cloudSet = [],
  detectionSet,
  detectedId = -1,
  threshold = 0.5,
  observed,
  maxR,
  focusR;
const presets = [
  [11, 13, "Rotate the lobes"],
  [0, 5, "Grow the shell"],
  [1, 4, "Same energy"],
  [9, 23, "Add a node"],
];
function compareCurrent() {
  labTab = "compare";
  sourceId = -1;
  switchMode("lab");
}
function openLab() {
  if (sourceId !== saved) {
    sourceId = saved;
    pair = [
      saved,
      { 0: 1, 1: 0, 2: 3, 3: 4, 4: 2, 5: 1, 9: 23, 11: 13, 13: 11, 23: 9 }[
        saved
      ] ?? (saved + 1) % 30,
    ];
    resetAngles();
  }
  lab.innerHTML = `<div class="labtop"><div class="seg"><button id="compareTab" onclick="showLab('compare')">Compare orbitals</button><button id="detectTab" onclick="showLab('detect')">Detections</button></div><div class="flex"><button id="labSpin" class="small" title="Auto-rotate" onclick="toggleSpin()">${icon("rotate")}<span>Rotate</span></button><button class="small" onclick="resetAngles();drawLab()" title="Reset view">${icon("reset")}<span>Reset view</span></button></div></div><section id="experiment"></section>`;
  showLab(labTab);
}
function resetAngles() {
  labX = pair.some((i) => states[i].suffix.includes("z")) ? 0.8 : 0.32;
  labY = -0.28;
}
function showLab(tab) {
  pauseLab();
  labTab = tab;
  for (const t of ["compare", "detect"])
    $("#" + t + "Tab").classList.toggle("active", t === tab);
  if (tab === "compare") buildPair();
  else buildDetector();
  $$("#lab canvas").forEach(attachDrag);
  drawLab();
}
function attachDrag(canvas) {
  let last;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Drag or use arrow keys to rotate the orbital",
  );
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = e;
    if (labSpin) toggleSpin();
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId) || !last) return;
    labY += (e.clientX - last.clientX) * 0.01;
    labX += (e.clientY - last.clientY) * 0.01;
    last = e;
    drawLab();
  };
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    labY += e.key === "ArrowLeft" ? -0.15 : e.key === "ArrowRight" ? 0.15 : 0;
    labX += e.key === "ArrowUp" ? -0.15 : e.key === "ArrowDown" ? 0.15 : 0;
    drawLab();
  };
}
function pauseLab() {
  cancelAnimationFrame(labFrame);
  labFrame = null;
  running = labSpin = false;
  $("#labSpin")?.classList.remove("active");
}
function toggleSpin() {
  labSpin = !labSpin;
  $("#labSpin").classList.toggle("active", labSpin);
  animateLab();
}
function animateLab() {
  if (labFrame) return;
  labTime = performance.now();
  function loop(t) {
    labFrame = null;
    if (mode !== "lab" || (!running && !labSpin)) return;
    let dt = Math.min(100, t - labTime);
    labTime = t;
    if (!dialog.open) {
      if (labSpin) labY += dt * 0.00055;
      if (running) {
        growth = (growth + hits + 80) * Math.exp(dt * 0.00048 * rate) - 80;
        hits = Math.min(100000, Math.floor(growth));
        growth -= hits;
        if (hits >= 100000) running = false;
        updateCounter();
      }
      drawLab();
    }
    labFrame = requestAnimationFrame(loop);
  }
  labFrame = requestAnimationFrame(loop);
}
function picker(j) {
  let s = states[pair[j]];
  return `<button class="pick" title="Change orbital" onclick="pickLab(${j})"><span>${s.label}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>`;
}
function pickLab(j) {
  modal(
    "Choose an orbital",
    [1, 2, 3, 4]
      .map(
        (n) =>
          `<h3>Shell ${n}</h3><div class="flex">${states
            .filter((s) => s.n === n)
            .map(
              (s) =>
                `<button class="tile ${s.index === pair[j] ? "active" : ""}" onclick="dialog.close();pair[${j}]=${s.index};resetAngles();showLab(labTab)">${thumb(s)}<span>${s.label}</span></button>`,
            )
            .join("")}</div>`,
      )
      .join(""),
  );
}
function buildPair() {
  const [a, b] = pair.map((i) => states[i]),
    both = [a, b];
  cloudSet = both.map((s) => sample(s, 155000));
  maxR = Math.max(...both.map((s) => radial(s).radius)) * 1.18;
  focusR = maxR * 0.45;
  const equal = a.n === b.n,
    same = equal && a.l === b.l;
  let insight =
    a === b
      ? "Both views show the same state. Select either name to change it."
      : same
        ? "These orbitals have identical radial distributions. Rotate both to see how their angular patterns differ."
        : equal
          ? "Same shell, same energy in hydrogen. The different shapes redistribute probability between the nucleus and the outer cloud."
          : "The higher shell has a less tightly bound electron. Use a shared scale to compare the spatial extent of both clouds.";
  $("#experiment").innerHTML = `<div class="pair">${both
    .map(
      (s, j) =>
        `<article><div class="pickRow"><b>${j ? "B" : "A"}</b>${picker(j)}<button class="jump" title="Open in Explorer" onclick="saved=${s.index};switchMode('explore')">Explore ${icon("arrow")}</button></div><canvas></canvas><div class="metrics">${[
          ["Angular nodes", s.l],
          ["Radial nodes", s.n - s.l - 1],
          ["Energy", (-13.6 / s.n ** 2).toFixed(2) + " eV"],
        ]
          .map(([k, v]) => `<div><small>${k}</small><div>${v}</div></div>`)
          .join("")}</div></article>`,
    )
    .join("")}</div>
 <div class="pairActions"><div class="flex">${presets.map(([x, y, title]) => `<button class="small ${a.index === x && b.index === y ? "active" : ""}" onclick="pair=[${x},${y}];resetAngles();showLab('compare')">${title}</button>`).join("")}</div><label><input type="checkbox" ${shared ? "checked" : ""} onchange="shared=this.checked;drawLab()">Shared scale</label></div>
 <div class="readout"><div><div class="eyebrow">Radial probability</div><p>${insight}</p><div id="readValues"></div></div>
 <div class="curves"><svg viewBox="0 0 500 115" id="curves"></svg><input type="range" aria-label="Measurement radius" min="0" max="1000" value="450" oninput="focusR=this.value*maxR/1000;measurePair()"></div></div>`;
  const lines = both.map((s) => {
    const { dr, density, sum } = radial(s);
    return Array.from(
      { length: 501 },
      (_, i) => (density[Math.round((maxR * i) / 500 / dr)] || 0) / (dr * sum),
    );
  });
  const peak = Math.max(...lines.flat());
  $("#curves").innerHTML =
    '<path d="M0 102h500M0 55h500M0 8h500" stroke="#ffffff18"/>' +
    lines
      .map(
        (line, i) =>
          `<polyline fill="none" stroke="${i ? "#b394ff" : "#ffb785"}" stroke-width="2.4" stroke-dasharray="${i ? "6 4" : "none"}" points="${line.map((v, x) => x + "," + (102 - (94 * v) / peak).toFixed(2)).join(" ")}"/>`,
      )
      .join("") +
    '<path id="cursor" stroke="#fff" stroke-width="1.4"/>';
  measurePair();
}
function probAt(s, r) {
  let { cdf, dr, sum } = radial(s);
  return (cdf[Math.round(r / dr)] ?? sum) / sum;
}
function measurePair() {
  $("#cursor").setAttribute("d", "M" + (500 * focusR) / maxR + " 0v110");
  $("#readValues").innerHTML =
    `Within ${focusR.toFixed(2)} a₀ &nbsp; <strong>A · ${(probAt(states[pair[0]], focusR) * 100).toFixed(1)}%</strong> &nbsp; <strong>B · ${(probAt(states[pair[1]], focusR) * 100).toFixed(1)}%</strong>`;
}
function fitCanvas(c) {
  const d = Math.min(devicePixelRatio * 1.3, 1.7, 900 / c.clientWidth);
  let w = Math.round(c.clientWidth * d),
    h = Math.round(c.clientHeight * d);
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return Math.min(w, h) * 0.5;
}
function drawLab() {
  if (mode !== "lab" || !lab.clientWidth || !$("#lab canvas")?.clientWidth) return;
  const M = matrix(labX, labY, 0.065);
  if (labTab === "detect") {
    paintHits(M);
    return;
  }
  const radii = pair.map((i) => radial(states[i]).radius);
  $$("#lab canvas").forEach((c, j) => {
    const R = fitCanvas(c) * (shared ? radii[j] / Math.max(...radii) : 1);
    render(c, cloudSet[j], M, R, true);
  });
}
window.addEventListener("resize", drawLab);

function buildDetector() {
  $("#experiment").innerHTML =
    `<div class="detector"><article><div class="pickRow">${picker(0)}<small>Simulated positions</small></div><canvas id="hits"></canvas><div class="hitkey"><i></i>Inside sphere <i></i>Outside sphere</div></article>
 <div class="run"><div class="eyebrow">Position experiment</div><h2>From dots to density</h2><p>Each dot is one measurement on a fresh hydrogen atom in the same state. How closely will your sample match the prediction?</p>
 <div id="total"></div><div class="flex"><button class="action" id="run" onclick="toggleRun()"></button><button class="choice" onclick="addHits(1)">+1</button><button class="choice" onclick="addHits(100)">+100</button><button class="small" id="speed" onclick="rate=rate===1?4:rate===4?.5:1;this.textContent=rate+'×'">${rate}×</button><button title="New sample" onclick="fresh()" class="small">${icon("reset")}</button></div>
 <div class="measure"><label>Sphere radius <strong id="rad"></strong><input type="range" value="${threshold * 100}" min="1" max="105" oninput="threshold=this.value/100;recount();updateCounter();drawLab()"></label>
 <div id="estimates"></div><button id="csv" class="small" onclick="exportSample()">Export positions ↓ CSV</button></div><small>The circle outlines a 3D sphere. Violet dots can appear inside it when projected from in front or behind. Counts include points beyond the frame.</small></div></div>`;
  if (detectedId !== pair[0]) fresh();
  else updateCounter();
}
function fresh() {
  detectedId = pair[0];
  running = false;
  hits = 0;
  growth = 0;
  detectionSet = sample(
    states[detectedId],
    100000,
    Math.floor(Math.random() * 4294967296),
  );
  recount();
  updateCounter();
  drawLab();
}
function recount() {
  observed = new Uint32Array(100001);
  for (let j = 0, i = 0; j < 100000; j++, i += 4) {
    const d = detectionSet;
    observed[j + 1] =
      observed[j] +
      (d[i] ** 2 + d[i + 1] ** 2 + d[i + 2] ** 2 <= threshold ** 2 ? 1 : 0);
  }
}
function toggleRun() {
  if (hits === 100000) fresh();
  running = !running;
  updateCounter();
  animateLab();
}
function addHits(n) {
  running = false;
  hits = Math.min(100000, hits + n);
  updateCounter();
  drawLab();
}
function updateCounter() {
  const s = states[detectedId],
    r = threshold * radial(s).radius;
  $("#csv").disabled = !hits;
  $("#rad").textContent = r.toFixed(2) + " a₀";
  $("#total").innerHTML =
    hits.toLocaleString("en-US") +
    " <small>" +
    (hits === 1 ? "detection" : "detections") +
    "</small>";
  $("#run").textContent = running
    ? "Pause"
    : hits === 100000
      ? "Run again"
      : hits
        ? "Resume"
        : "Start run";
  $("#estimates").innerHTML = [
    ["Predicted", 100 * probAt(s, r)],
    ["Observed", hits ? (100 * observed[hits]) / hits : null],
  ]
    .map(
      ([k, v]) =>
        `<div>${k}<b>${v === null ? "—" : v.toFixed(2) + "%"}</b></div><div class="track"><div style="width:${v || 0}%"></div></div>`,
    )
    .join("");
}
function paintHits(M) {
  const c = $("#hits"),
    R = fitCanvas(c) * 0.89,
    w = c.width,
    h = c.height,
    ctx = c.getContext("2d"),
    d = detectionSet;
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, R * threshold, 0, Math.PI * 2);
  ctx.setLineDash([5, 7]);
  ctx.strokeStyle = "#ffdbb699";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const size = hits < 300 ? 4 : hits < 4000 ? 2.8 : 1.7;
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 2; k++) {
    ctx.fillStyle = k ? "#ffad65" : "#9570ff";
    ctx.globalAlpha = Math.max(
      0.23,
      Math.min(0.96, ((220 / Math.sqrt(hits + 1)) * R) / 400),
    );
    if (hits < 300) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = ctx.fillStyle;
    }
    for (let j = 0, i = 0; j < hits; j++, i += 4) {
      if (observed[j + 1] - observed[j] !== k) continue;
      const x = d[i],
        y = d[i + 1],
        z = d[i + 2];
      ctx.fillRect(
        w / 2 + R * (M[0] * x + M[1] * y + M[2] * z) - size / 2,
        h / 2 - R * (M[3] * x + M[4] * y + M[5] * z) - size / 2,
        size,
        size,
      );
    }
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  if (!hits) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#d2cce1";
    ctx.font = "22px Segoe UI";
    ctx.fillText("Ready to sample", w / 2, h / 2 + 7);
  }
}
function reviewQuiz() {
  modal(
    score + " / 5 correct",
    "<p>" +
      (score === 5
        ? "All five correct. Try a fresh set of clouds."
        : "Revisit any question to rotate the cloud and read its explanation.") +
      "</p>" +
      rounds
        .map(
          (r, i) =>
            `<button class="review" onclick="dialog.close();step=${i};nextCloud()">${thumb(r.s)}<span>${r.q}<br><small>${r.s.name} · Your answer ${r.options[r.user]} · Correct answer ${r.options[r.answer]}</small></span><b class="${r.user === r.answer ? "correct" : "wrong"}">${r.user === r.answer ? "✓" : "×"}</b></button>`,
        )
        .join("") +
      '<button class="action" onclick="dialog.close();startQuiz()">New challenge</button>',
  );
}
function exportSample() {
  running = false;
  updateCounter();
  const s = states[detectedId],
    scale = radial(s).radius;
  const rows = [
    "orbital,measurement,x_a0,y_a0,z_a0,distance_a0,sphere_radius_a0,inside",
  ];
  for (let j = 0, i = 0; j < hits; j++, i += 4) {
    const x = detectionSet[i] * scale,
      y = detectionSet[i + 1] * scale,
      z = detectionSet[i + 2] * scale;
    rows.push(
      [
        s.name,
        j + 1,
        ...[x, y, z, Math.hypot(x, y, z), threshold * scale].map((v) =>
          v.toFixed(7),
        ),
        observed[j + 1] - observed[j],
      ].join(","),
    );
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + rows.join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.download = "Orbitals-" + s.name + "-" + hits + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
