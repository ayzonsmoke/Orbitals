const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const paths = {
  nodes:
    "M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20 M12 2C6 2 6 22 12 22S18 2 12 2 M2 12C2 6 22 6 22 12S2 18 2 12",
  book: "M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21",
  full: "M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15",
  rotate: "M4 11a8 8 0 1 1 2 7M4 5v6h6",
  slice: "M2 9l10-6 10 6-10 6Z M2 14l10 6 10-6",
  axis: "M12 3V14L3 19M12 14L21 19M9 6l3-3 3 3M4 15l-1 4 4 1M20 15l1 4-4 1",
  plus: "M5 12H19M12 5V19",
  minus: "M5 12H19",
  reset: "M3 12a9 9 0 1 0 9-9L8 3M12 7 8 3 12 0",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  close: "M5 5l14 14M5 19 19 5",
  arrow: "M4 12h16M14 6l6 6-6 6",
  drag: "M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7q0 7-7 7-4 0-6-3l-4-6q0-3 3-1l2 2z",
  mouse: "M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>';
for (let b of $$("[data-i]")) {
  b.innerHTML = icon(b.dataset.i) + b.innerHTML;
  if (b.title) b.setAttribute("aria-label", b.title);
}
const space = $("#space"),
  cloud = $("#cloud"),
  axes = $("#axes"),
  info = $("#info"),
  dialog = $("dialog"),
  sheet = $("#sheet");
let current = states[11],
  data,
  ax,
  ay,
  az,
  zoom,
  spin = false,
  showAxes = true,
  showNodes = false,
  cut = null,
  mode = "explore",
  timer,
  frame,
  dragging = false;
const baseView = () => {
  ax = 0.34;
  ay = -0.25;
  az = 0.135;
  zoom = 1;
};
function draw(fast = false) {
  if (!space.clientWidth) return;
  const w = cloud.width,
    h = cloud.height,
    M = matrix(ax, ay, az),
    R = Math.min(w * 0.42, h * 0.47) * zoom;
  const ctx = axes.getContext("2d"),
    d = w / space.clientWidth;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  if (showAxes)
    for (let j = 0; j < 3; j++) {
      let x = M[j],
        y = -M[3 + j];
      if (Math.hypot(x, y) < 0.12) continue;
      ctx.shadowColor = "#040412";
      ctx.shadowBlur = 4 * d;
      let r = Math.min(
        R * 1.13,
        (h * 0.48 - 14 * d) / Math.abs(y),
        (w * 0.48 - 23 * d) / Math.abs(x),
      );
      ctx.beginPath();
      ctx.setLineDash([4 * d, 6 * d]);
      ctx.moveTo(-x * r, -y * r);
      ctx.lineTo(x * r, y * r);
      ctx.strokeStyle = "#bdbada55";
      ctx.lineWidth = d * 0.85;
      ctx.stroke();
      ctx.fillStyle = "#cdcbe3";
      ctx.font = "italic " + 17 * d + "px Georgia";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("xyz"[j], x * (r + 13 * d), y * (r + 13 * d));
    }
  if (showNodes && !cut && mode === "explore") drawNodes(ctx, current, M, R, d);
  ctx.restore();
  render(cloud, data, M, R, false, cut, fast);
}
function update() {
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = null;
      draw(true);
    });
  clearTimeout(timer);
  timer = setTimeout(() => draw(), 130);
}
function size() {
  if (!space.clientWidth) return;
  let d = Math.min(
    1.8,
    Math.max(devicePixelRatio, 1.25),
    1450 / space.clientWidth,
  );
  for (let c of [axes, cloud]) {
    c.width = space.clientWidth * d;
    c.height = space.clientHeight * d;
  }
  let stars = [],
    rand = Math.random;
  for (let i = 0; i < 520; i++)
    stars.push(
      rand() * 100 +
        "vw " +
        rand() * 100 +
        "vh " +
        rand() * 1.6 +
        "px " +
        (rand() * 0.9 - 0.35) +
        "px rgba(190,181,226," +
        (rand() * 0.48 + 0.05) +
        ")",
    );
  $("#sky").innerHTML =
    '<div style="width:1px;height:1px;box-shadow:' +
    stars.join(",") +
    '"></div>';
  strip();
  draw();
}
const desc = (s) => {
  const { l, suffix, n } = s,
    k = n - l - 1;
  if (!l)
    return k
      ? "Inside this spherical cloud, " +
          k +
          " spherical " +
          (k === 1 ? "node separates" : "nodes separate") +
          " regions of opposite phase."
      : "A spherical cloud with no nodes. The probability density is highest at the nucleus.";
  if (l === 1)
    return (
      "Two lobes point along the " +
      suffix +
      "-axis. A nodal plane through the nucleus separates their opposite phases."
    );
  if (suffix === "z²")
    return "Two lobes stretch along the z-axis. A ring of opposite phase wraps around their waist.";
  if (l === 2)
    return suffix === "x²−y²"
      ? "Four lobes point along the x and y axes. Two diagonal nodal planes separate them."
      : "Four lobes lie between the " +
          suffix[0] +
          " and " +
          suffix[1] +
          " axes. Two nodal planes separate regions of opposite phase.";
  return [
    "Two polar lobes and two rings alternate in phase. Slice through the z-axis to see the pattern.",
    "Four outer lobes and two inner lobes meet around three angular nodes.",
    "Four outer lobes and two inner lobes meet around three angular nodes.",
    "Eight lobes fill the spaces between three perpendicular nodal planes.",
    "Eight lobes sit above and below the xy-plane. Compare this with the xyz orientation.",
    "Six alternating lobes spread across the xy-plane, with a pair along x.",
    "Six alternating lobes spread across the xy-plane, with a pair along y.",
  ][s.index - 23];
};
function details() {
  const s = current;
  info.innerHTML =
    '<div class="eyebrow">Hydrogen orbital</div><h1 class="' +
    (s.suffix.length > 4 ? "long" : "") +
    '">' +
    s.label +
    "</h1><p>" +
    desc(s) +
    '</p><div class="flex">' +
    ["n", "ℓ", "|m|"]
      .map(
        (v, j) =>
          '<button class="chip" onclick="quantum(' +
          j +
          ')">' +
          v +
          " <b>" +
          [s.n, s.l, s.m][j] +
          "</b></button>",
      )
      .join("") +
    '</div><button class="detail" onclick="analysisPanel()">Orbital details ' +
    icon("arrow") +
    '</button><button class="detail compareLink" onclick="compareCurrent()">Compare <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><path d="M10 3H3v18h7zM14 3h7v18h-7z"/></svg></button>';
}
function tile(s) {
  return (
    '<button class="tile ' +
    (current === s ? "active" : "") +
    '" onclick="choose(' +
    s.index +
    ')" title="' +
    s.name +
    '">' +
    thumb(s) +
    "<span>" +
    s.label +
    "</span></button>"
  );
}
function strip() {
  if (mode !== "explore") return;
  const count =
    innerWidth < 548 ? 3 : innerWidth < 740 ? 5 : innerWidth < 960 ? 7 : 9;
  const start = Math.max(
    0,
    Math.min(states.length - count, current.index - (count >> 1)),
  );
  $("#strip").innerHTML = states
    .slice(start, start + count)
    .map(tile)
    .join("");
}
function choose(i) {
  stop();
  dialog.close();
  current = states[(i + 30) % 30];
  data = sample(current, 390000);
  baseView();
  if (current.suffix.includes("z")) {
    ax = 0.91;
    ay = -0.53;
  }
  setCut(null);
  strip();
  if (mode === "explore") {
    details();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      cloud.animate(
        [
          { opacity: 0.28, transform: "scale(.96)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 300, easing: "ease-out" },
      );
  }
}
function setCut(c) {
  cut = c;
  nodeControls();
  $("#slice").classList.toggle("active", !!c);
  $("#core").hidden = !!c;
  $("#cut").innerHTML = c
    ? ["yz", "xz", "xy"]
        .map(
          (v, i) =>
            '<button class="small ' +
            (c.axis === i ? "active" : "") +
            '" onclick="sliceAt(' +
            i +
            ')">' +
            v +
            "</button>",
        )
        .join("") +
      '<input aria-label="Section offset" type="range" min="-95" max="95" value="' +
      c.pos * 100 +
      '" oninput="cut.pos=this.value/100;update()"><button title="Close section" onclick="resetView()">' +
      icon("close") +
      "</button>"
    : "";
  $("#hint").innerHTML = c
    ? ""
    : icon("drag") +
      "Drag to rotate" +
      (innerWidth > 700
        ? "<span>·</span>" + icon("mouse") + "Scroll to zoom"
        : "");
  draw();
}
function sliceAt(axis) {
  stop();
  baseView();
  ax = axis === 1 ? Math.PI / 2 : 0;
  ay = axis === 0 ? -Math.PI / 2 : 0;
  az = 0;
  setCut({ axis, pos: current.suffix === "xyz" ? 0.32 : 0 });
}
function stop() {
  spin = false;
  $("#spin").classList.remove("active");
}
function resetView() {
  stop();
  baseView();
  if (current.suffix.includes("z")) {
    ax = 0.91;
    ay = -0.53;
  }
  setCut(null);
}
function nodeControls() {
  const active = showNodes && !cut && mode === "explore";
  $("#nodes").title = active ? "Hide nodal surfaces" : "Show nodal surfaces";
  $("#nodes").hidden = mode !== "explore";
  $("#nodes").classList.toggle("active", active);
  $("#nodes").setAttribute("aria-pressed", active);
  $("#nodeKey").hidden = !active;
  if (active) $("#nodeKey").textContent = nodeCaption(current);
}
$("#nodes").onclick = () => {
  if (cut) {
    showNodes = true;
    resetView();
  } else {
    showNodes = !showNodes;
    nodeControls();
    draw();
  }
};
$("#reset").onclick = resetView;
$("#slice").onclick = () =>
  cut ? resetView() : sliceAt(sectionPlane(current));
$("#axis").onclick = () => {
  $("#axis").classList.toggle("active", (showAxes = !showAxes));
  draw();
};
function changeZoom(x) {
  zoom = Math.min(3, Math.max(0.5, zoom * x));
  update();
}
$("#plus").onclick = () => changeZoom(1.17);
$("#minus").onclick = () => changeZoom(1 / 1.17);
$("#prev").onclick = () => choose(current.index - 1);
$("#next").onclick = () => choose(current.index + 1);
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
if (!document.fullscreenEnabled) $("#full").hidden = true;
function sectionPlane(s) {
  return s.suffix === "yz" || s.suffix === "yz²"
    ? 0
    : s.suffix.includes("z")
      ? 1
      : 2;
}
let last = 0;
function tick(now) {
  if (!spin) return;
  if (!dialog.open) {
    ay += Math.min(now - last, 60) * 0.00045;
    draw(true);
  }
  last = now;
  requestAnimationFrame(tick);
}
$("#spin").onclick = () => {
  if (spin) {
    stop();
    draw();
  } else {
    spin = true;
    $("#spin").classList.add("active");
    requestAnimationFrame(tick);
  }
};
const pointers = new Map();
space.onpointerdown = (e) => {
  if (spin) {
    stop();
    update();
  }
  space.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
};
space.onlostpointercapture = (e) => pointers.delete(e.pointerId);
space.onpointermove = (e) => {
  let old = pointers.get(e.pointerId);
  if (!old) return;
  if (pointers.size === 2) {
    let other = [...pointers.values()].find((v) => v !== old),
      dist = (v) =>
        Math.hypot(other.clientX - v.clientX, other.clientY - v.clientY);
    changeZoom(dist(e) / Math.max(1, dist(old)));
  } else {
    ay += (e.clientX - old.clientX) * 0.009;
    ax += (e.clientY - old.clientY) * 0.009;
    update();
  }
  pointers.set(e.pointerId, e);
};
space.onwheel = (e) => {
  e.preventDefault();
  changeZoom(Math.exp(-e.deltaY * 0.0015));
};
space.onkeydown = (e) => {
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    ay += e.key === "ArrowLeft" ? -0.12 : e.key === "ArrowRight" ? 0.12 : 0;
    ax += e.key === "ArrowUp" ? -0.12 : e.key === "ArrowDown" ? 0.12 : 0;
    update();
  }
};
function modal(title, body) {
  sheet.innerHTML =
    '<div class="eyebrow">Orbitals</div><h2>' + title + "</h2>" + body;
  dialog.showModal();
  dialog.scrollTop = 0;
}
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  const rect = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom)
  )
    dialog.close();
};
$("#library").onclick = () =>
  modal(
    "Orbital library",
    [1, 2, 3, 4]
      .map(
        (n) =>
          "<h3>Shell " +
          n +
          '</h3><div class="flex">' +
          states
            .filter((s) => s.n === n)
            .map(tile)
            .join("") +
          "</div>",
      )
      .join(""),
  );
window.onresize = size;
choose(11);
size();
$("nav button").classList.add("active");
