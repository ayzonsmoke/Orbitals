const assert = require("node:assert/strict");
const { states, radial, sample } = require("node:vm").runInNewContext(
  require("node:fs").readFileSync(__dirname + "/cloud.js", "utf8") +
    "\n;({states,radial,sample})",
);
assert.equal(states.length, 30);
for (const s of states) {
  const { roots, cdf, dr, sum } = radial(s);
  assert.equal(roots.length, s.n - s.l - 1);
  assert.ok(sample(s, 1000).every(Number.isFinite));
  const mean =
    cdf.reduce((a, c, i) => a + (c - (cdf[i - 1] || 0)) * (i - 0.5) * dr, 0) /
    sum;
  assert.ok(
    Math.abs(mean - (3 * s.n * s.n - s.l * (s.l + 1)) / 2) < 0.003,
    s.name + " mean radius " + mean,
  );
}
const { cdf, dr, sum } = radial(states[0]);
const within = cdf[Math.round(1 / dr)] / sum;
assert.ok(Math.abs(within - (1 - 5 * Math.exp(-2))) < 1e-5);
console.log("All 30 states passed. P(1s within one Bohr radius) =", within);
const surfaces = require("node:vm").runInNewContext(
  require("node:fs").readFileSync(__dirname + "/nodes.js", "utf8") +
    "\n;surfaces",
);
for (const s of states) {
  const { planes, cones, equator } = surfaces(s);
  assert.equal(planes.length + cones.length * 2 + Number(equator), s.l);
  function zero(...coords) {
    assert.ok(Math.abs(s.angular(...coords)) < 1e-10, s.name);
  }
  for (let i = 0; i < 32; i++) {
    const a = i * 0.3,
      x = Math.cos(a),
      y = Math.sin(a);
    if (equator) zero(x, y, 0);
    for (let t of planes) zero(Math.cos(t) * x, Math.sin(t) * x, y);
    for (let z of cones) {
      let h = Math.sqrt(1 - z * z);
      zero(x * h, y * h, z);
      zero(x * h, y * h, -z);
    }
  }
}
console.log("Verified nodal surfaces of all 30 orbitals.");
