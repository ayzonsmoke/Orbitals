function quantum(j) {
  const s = current,
    key = ["n", "l", "m"][j];
  const body = [
    "The shell sets the hydrogen energy and helps determine the cloud’s size. Choose a shell to see which shapes it permits.",
    "The angular momentum number ℓ sets the shape family. For shell n, it ranges from 0 to n − 1. Each family has 2ℓ + 1 orbitals.",
    "The magnetic quantum number m ranges from −ℓ to +ℓ. These real shapes mix the +m and −m states when |m| is nonzero. The two shapes for a given nonzero |m| differ by a rotation around z.",
  ][j];
  modal(
    ["Principal number · n", "Shape · ℓ", "Orientation · |m|"][j],
    "<p>" +
      body +
      '</p><div class="flex">' +
      [1, 2, 3, 4]
        .slice(0, [4, s.n, s.l + 1][j])
        .map((x, i) => {
          const val = j ? i : x;
          return (
            '<button class="choice ' +
            (val === s[key] ? "active" : "") +
            '" onclick="changeNumber(' +
            j +
            "," +
            val +
            ')">' +
            val +
            (j === 1 ? " · " + families[i] : "") +
            "</button>"
          );
        })
        .join("") +
      '</div><h3>Available orientations</h3><div class="flex">' +
      states
        .filter((t) => t.base === s.base)
        .map(tile)
        .join("") +
      "</div>",
  );
}
function changeNumber(j, v) {
  const n = j === 0 ? v : current.n,
    l = Math.min(n - 1, j === 1 ? v : current.l);
  const pool = states.filter(
    (s) => s.n === n && s.l === l && (j !== 2 || s.m === v),
  );
  choose((pool.find((s) => s.suffix === current.suffix) || pool[0]).index);
}
function analysisPanel() {
  const s = current,
    { roots, density, dr, maximum, radius } = radial(s),
    end = Math.round((radius * 1.2) / dr);
  const points = density
    .slice(0, end + 1)
    .map((p, i) =>
      i % 4
        ? ""
        : (10 + (500 * i) / end).toFixed(1) +
          "," +
          (133 - (120 * p) / maximum).toFixed(2),
    )
    .join(" ");
  modal(
    s.label + " · Inside the cloud",
    '<div class="flex"><div class="chip">' +
      s.l +
      ' angular nodes</div><div class="chip">' +
      roots.length +
      " radial nodes</div></div><p>Angular nodes come from the shape (ℓ). Radial nodes are spherical gaps (n − ℓ − 1). Together they give " +
      (s.n - 1) +
      ' nodes.</p><h3>Radial probability density</h3><svg id="plot" viewBox="0 0 530 165"><defs><linearGradient id="gradient" x2="0" y2="1"><stop stop-color="#ffb785" stop-opacity=".42"/><stop offset="1" stop-color="#ffb785" stop-opacity=".03"/></linearGradient></defs><polygon points="10,133 ' +
      points +
      ' 510,133" fill="url(#gradient)"/><polyline points="' +
      points +
      '" fill="none" stroke="#ffb785" stroke-width="2"/><path d="M10 133H510" stroke="#ffffff50"/>' +
      roots
        .map(
          (r) =>
            '<path d="M' +
            (10 + (500 * r) / (end * dr)) +
            ' 10v123" stroke="#bc99ff" stroke-dasharray="4 4"/>',
        )
        .join("") +
      '<path id="probeLine" stroke="#fff" stroke-width="1.5"/><g fill="#ccc" font-size="13"><text x="8" y="154">0</text><text x="260" y="154" text-anchor="middle">Distance from nucleus</text><text x="516" y="154" text-anchor="end">' +
      (end * dr).toFixed(1) +
      ' a₀</text></g></svg><div class="probe"><output id="prob"></output><input aria-label="Probe radius" type="range" min="0" max="' +
      end +
      '" value="' +
      Math.round(end * 0.52) +
      '" oninput="probe(this)"></div><p>Peaks mark likely distances, counting every direction. The vertical scale is relative to this curve’s highest peak. One Bohr radius (a₀) is about 52.9 pm.' +
      (roots.length
        ? " Violet lines mark radial nodes at " +
          roots.map((v) => v.toFixed(2)).join(", ") +
          " a₀."
        : "") +
      '</p><button class="action" onclick="dialog.close();sliceAt(' +
      sectionPlane(s) +
      ')">See a cross section ' +
      icon("arrow") +
      "</button>",
  );
  probe($(".probe input"));
}
function probe(el) {
  const { dr, cdf, sum } = radial(current);
  $("#prob").textContent =
    ((100 * cdf[el.value]) / sum).toFixed(1) +
    "% probability within " +
    (el.value * dr).toFixed(2) +
    " a₀";
  $("#probeLine").setAttribute(
    "d",
    "M" + (10 + (500 * el.value) / el.max) + " 10v123",
  );
}
const phaseText =
  "Peach and violet show opposite signs of the wavefunction ψ. Both give positive probability density |ψ|². The signs matter when waves overlap and reinforce or cancel one another. Swapping both colours leaves the physics unchanged.";
$("#phaseHelp").onclick = () =>
  modal(
    "Two colours, one electron",
    "<p>" +
      phaseText +
      "</p><p>A node is a place where ψ is zero. Try rotating a p orbital until the lobes overlap. A slice helps separate what lies in front from what lies behind.</p>",
  );
$("#guide").onclick = () =>
  modal(
    "Field guide",
    '<img class="guideCover" alt="Orbitals · Peach and violet lobes of a 3d orbital" width="1800" height="600" src="orbitals-720.webp" srcset="orbitals-720.webp 720w, orbitals-1800.webp 1800w" sizes="(max-width: 710px) 88vw, 580px">' + "<h3>What am I looking at?</h3><p>Each dot samples a possible position of one electron in hydrogen. Dense regions are more likely. The white light marks the nucleus. Dragging or spinning rotates your view.</p><p>" +
      phaseText +
      "</p><h3>Try three experiments</h3><p>Tap an experiment to open it in Explorer.</p>" +
      [
        [
          1,
          "Find a hidden shell",
          "Slide the xy section through 2s. Watch the central region disappear as the plane moves outward.",
        ],
        [
          8,
          "Turn a dumbbell end-on",
          "Rotate 3pᶻ until its lobes overlap. Look for the extra radial node in a section.",
        ],
        [
          9,
          "Cut through a ring",
          "The xz section of 3dᶻ² cuts through the waist twice. Switch to xy to see the whole ring.",
        ],
      ]
        .map(
          ([id, title, body]) =>
            '<button class="detail" style="margin:0" onclick="experiment(' +
            id +
            ')">' +
            title +
            icon("arrow") +
            "</button><p>" +
            body +
            "</p>",
        )
        .join("") +
      "<h3>See the nodes</h3><p>Choose the wireframe sphere in Explorer. Mint outlines trace nodal surfaces where the probability density vanishes. The surfaces extend beyond the drawn edges. Switch to a slice to inspect a thin section instead.</p><h3>Run an experiment</h3><p>Compare two orbitals at the same scale and drag either cloud to rotate both. Move the graph slider to compare probabilities inside the same radius. The curves show radial probability density. A solid line represents A and a dashed line represents B.</p><p>Detections draws new random positions. Its colours indicate distance from the nucleus. Start with a few samples, then run to 100,000 and compare your measured fraction with the prediction.</p><h3>How to read the model</h3><p>The library includes every real hydrogen orbital for n = 1 to 4. Each view fits its cloud independently. Brightness enhances angular contrast and fades the outer tail. Sections show a thin slab. Use Orbital details for quantitative distances.</p><h3>Build and practise</h3><p>Atom Builder uses the ground-state filling rules for neutral atoms H to Ar. Challenges gives five questions with instant feedback. Your best score stays in this browser when storage is available.</p>",
  );
function experiment(i) {
  dialog.close();
  switchMode("explore");
  choose(i);
  if (i !== 8) sliceAt(i === 1 ? 2 : 1);
}

let saved = 11;
function switchMode(m) {
  if (mode === "explore") saved = current.index;
  window.scrollTo(0, 0);
  stop();
  clearInterval(autoplay);
  autoplay = null;
  mode = m;
  $$("nav button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mode === m),
  );
  $("#explore").hidden = m === "build" || m === "lab";
  $("#lab").hidden = m !== "lab";
  pauseLab();
  $("#build").hidden = m !== "build";
  $("footer").hidden = m !== "explore";
  $("#explore").classList.toggle("testing", m === "quiz");
  info.classList.toggle("quiz", m === "quiz");
  if (m === "lab") {
    openLab();
    return;
  }
  if (m === "build") {
    builder();
    return;
  }
  if (m === "explore") choose(saved);
  else if (!rounds.length) startQuiz();
  else {
    nextCloud();
  }
  size();
}
for (let b of $$("nav button"))
  b.onclick = () => {
    if (mode !== b.dataset.mode) switchMode(b.dataset.mode);
  };

const names =
    "Hydrogen Helium Lithium Beryllium Boron Carbon Nitrogen Oxygen Fluorine Neon Sodium Magnesium Aluminium Silicon Phosphorus Sulfur Chlorine Argon".split(
      " ",
    ),
  symbols = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar".split(" ");
const subs = ["1s", "2s", "2p", "3s", "3p"],
  boxes = [1, 1, 3, 1, 3];
let target = 8,
  slots,
  history,
  autoplay;
function startAtom(n) {
  clearInterval(autoplay);
  autoplay = null;
  target = n;
  slots = boxes.map((x) => Array(x).fill(0));
  history = [];
  builder();
}
function expected() {
  const row = slots.findIndex((list) => list.includes(0) || list.includes(1));
  if (row < 0) return [-1, -1];
  return [row, slots[row].indexOf(Math.min(...slots[row]))];
}
function place(i, j) {
  const [r, c] = expected();
  if (history.length === target) return;
  if (slots[i][j] === 2)
    return builder(
      "Pauli exclusion principle — this orbital already has two electrons with opposite spins.",
    );
  if (i !== r)
    return builder(
      "Aufbau principle — fill the lower-energy " +
        subs[r] +
        " subshell before moving to " +
        subs[i] +
        ".",
    );
  if (slots[i][j] > slots[r][c])
    return builder(
      "Hund’s rule — put one electron in each " +
        subs[r] +
        " orbital before pairing any of them.",
    );
  slots[i][j]++;
  history.push([i, j]);
  builder();
}
function undo() {
  let last = history.pop();
  if (last) slots[last[0]][last[1]]--;
  builder();
}
function autoFill() {
  if (autoplay) {
    clearInterval(autoplay);
    autoplay = null;
    builder();
    return;
  }
  autoplay = setInterval(() => place(...expected()), 450);
  builder();
}
function builder(error) {
  if (!slots) return startAtom(target);
  const count = history.length,
    done = count === target,
    [r, c] = expected();
  if (done || mode !== "build") {
    clearInterval(autoplay);
    autoplay = null;
  }
  let singles = slots.flat().filter((x) => x === 1).length;
  const config = slots
    .map((list, i) => {
      const sum = list.reduce((a, b) => a + b, 0);
      return sum ? subs[i] + "<sup>" + sum + "</sup>" : "";
    })
    .join(" ");
  const tip = done
    ? "Ground state complete. " +
      names[target - 1] +
      " has " +
      singles +
      " unpaired electron" +
      (singles === 1 ? "" : "s") +
      "."
    : error ||
      "Choose a box in " +
        subs[r] +
        ". " +
        (slots[r][c]
          ? "Pair the next electron with opposite spin."
          : boxes[r] > 1
            ? "Occupy each box singly before pairing."
            : "Start with an upward spin.");
  $("#build").innerHTML =
    '<div class="eyebrow">Ground states · H to Ar</div><h2>Atom Builder</h2><div class="builder"><section class="panel"><h3>Choose a neutral atom</h3><p>Each proton needs one electron to balance its charge. How will you arrange them?</p><div id="elements">' +
    symbols
      .map(
        (s, i) =>
          '<button class="choice ' +
          (i + 1 === target ? "active" : "") +
          '" title="' +
          names[i] +
          '" onclick="startAtom(' +
          (i + 1) +
          ')"><small>' +
          (i + 1) +
          "</small>" +
          s +
          "</button>",
      )
      .join("") +
    '</div><p>Each box represents one orbital. Arrows show the two possible spin projections.</p></section><section class="panel"><div class="flex" style="justify-content:space-between"><h2>' +
    names[target - 1] +
    "</h2><strong>" +
    count +
    " / " +
    target +
    ' e⁻</strong></div><div style="font-size:21px;min-height:40px">' +
    (config.trim() || "Empty configuration") +
    "</div>" +
    slots
      .map(
        (list, i) =>
          '<div class="row"><b>' +
          subs[i] +
          "</b>" +
          list
            .map(
              (v, j) =>
                '<button class="box ' +
                (history.at(-1)?.[0] === i && history.at(-1)?.[1] === j
                  ? "recent"
                  : "") +
                '" aria-label="' +
                subs[i] +
                " orbital " +
                (j + 1) +
                ", " +
                v +
                ' electrons" onclick="place(' +
                i +
                "," +
                j +
                ')" ' +
                (autoplay || done ? "disabled" : "") +
                ">" +
                (v ? "↑" : "") +
                (v === 2 ? "<span>↓</span>" : "") +
                "</button>",
            )
            .join("") +
          "</div>",
      )
      .join("") +
    '<p aria-live="polite" style="min-height:54px;color:' +
    (error ? "#ffac97" : "#d8d4e3") +
    '">' +
    tip +
    '</p><div class="flex"><button class="action" onclick="' +
    (done ? "startAtom(" + ((target % 18) + 1) + ")" : "autoFill()") +
    '">' +
    (done ? "Next atom" : autoplay ? "Pause" : "Auto-fill") +
    '</button><button class="choice" onclick="undo()" ' +
    (!count || autoplay ? "disabled" : "") +
    '>Undo</button><button class="choice" onclick="startAtom(target)">Reset</button></div></section></div>';
}
let rounds = [],
  step = 0,
  score = 0,
  best = 0;
try {
  best = Number(localStorage.orbitalsBest) || 0;
} catch {}
const pick = (list) => list[Math.floor(Math.random() * list.length)];
function startQuiz() {
  step = score = 0;
  const a = pick([0, 2, 3, 4, 9, 10, 11, 12, 13, 23, 26, 28]),
    b = pick([2, 3, 4]),
    c = pick([5, 6, 7, 8, 9, 11, 14, 15, 16, 17, 18, 19, 20, 21, 22]),
    d = pick([0, 1, 2, 5, 6, 9, 14, 15, 18, 23]),
    e = pick([1, 5, 14]);
  const s = states[c],
    t = states[d];
  rounds = [
    [
      a,
      "Which family is this?",
      Array.from(families),
      states[a].l,
      desc(states[a]),
    ],
    [
      b,
      "Which axis runs through the lobes?",
      ["x", "y", "z"],
      b - 2,
      "A p orbital points along its named axis. Its nodal plane is perpendicular to that axis.",
    ],
    [
      e,
      "How many radial nodes can you find?",
      [0, 1, 2, 3],
      states[e].n - 1,
      "Each change of phase along a radius marks a spherical node. An s orbital has n − 1 radial nodes.",
    ],
    [
      c,
      "How many angular nodes does " + s.base + " have?",
      [0, 1, 2, 3],
      s.l,
      "The shape number ℓ counts angular nodes. The sequence s, p, d, f corresponds to 0, 1, 2, 3.",
    ],
    [
      d,
      "How many electrons fit in the entire " + t.base + " subshell?",
      [2, 6, 10, 14],
      t.l,
      "This subshell has " +
        (2 * t.l + 1) +
        " orbital" +
        (t.l ? "s" : "") +
        ". Each can accommodate two opposite spins.",
    ],
  ].map(([id, q, options, answer, why]) => ({
    s: states[id],
    q,
    options,
    answer,
    why,
    user: null,
  }));
  nextCloud();
}
function nextCloud() {
  choose(rounds[step].s.index);
  if (step === 2) sliceAt(2);
  if (!showAxes) $("#axis").click();
  question();
}
function answer(j) {
  const r = rounds[step];
  if (r.user !== null) return;
  r.user = j;
  if (j === r.answer) score++;
  if (step === 4) {
    best = Math.max(best, score);
    try {
      localStorage.orbitalsBest = best;
    } catch {}
  }
  question();
}
function question() {
  let r = rounds[step],
    done = r.user !== null,
    correct = r.user === r.answer;
  info.innerHTML =
    '<div class="eyebrow">Round ' +
    (step + 1) +
    " / 5 · Score " +
    score +
    "</div><h2>" +
    r.q +
    '</h2><div id="answers">' +
    r.options
      .map(
        (v, j) =>
          '<button class="choice ' +
          (done
            ? j === r.answer
              ? "correct"
              : j === r.user
                ? "wrong"
                : ""
            : "") +
          '" onclick="answer(' +
          j +
          ')">' +
          v +
          "</button>",
      )
      .join("") +
    '</div><div id="feedback" aria-live="polite">' +
    (done
      ? "<strong>" +
        (correct ? "Correct" : "Answer · " + r.options[r.answer]) +
        " — " +
        r.s.label +
        "</strong> " +
        r.why
      : step === 2
        ? "Count the colour changes from the centre outwards."
        : "Rotate the cloud or take a slice to investigate.") +
    "</div>" +
    (done
      ? '<button class="action" onclick="' +
        (step === 4 ? "reviewQuiz()" : "step++;nextCloud()") +
        '">' +
        (step === 4 ? "Review" : "Next question") +
        icon("arrow") +
        "</button>"
      : "") +
    (step === 4 && done ? " <strong> Best " + best + " / 5</strong>" : "");
}
