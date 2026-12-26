// Real hydrogen eigenfunctions, sampled separately in radius and direction.
const families = "spdf",
  shapes = [
    [["", 0, () => 1]],
    [
      ["x", 1, (x) => x],
      ["y", 1, (x, y) => y],
      ["z", 0, (x, y, z) => z],
    ],
    [
      ["z²", 0, (x, y, z) => (3 * z * z - 1) / 2],
      ["xz", 1, (x, y, z) => 2 * x * z],
      ["xy", 2, (x, y) => 2 * x * y],
      ["yz", 1, (x, y, z) => 2 * y * z],
      ["x²−y²", 2, (x, y) => x * x - y * y],
    ],
    [
      ["z³", 0, (x, y, z) => (z * (5 * z * z - 3)) / 2],
      ["xz²", 1, (x, y, z) => (x * (5 * z * z - 1)) / 1.38],
      ["yz²", 1, (x, y, z) => (y * (5 * z * z - 1)) / 1.38],
      ["xyz", 2, (x, y, z) => 5 * x * y * z],
      ["z(x²−y²)", 2, (x, y, z) => 2.5 * z * (x * x - y * y)],
      ["x(x²−3y²)", 3, (x, y) => x * (x * x - 3 * y * y)],
      ["y(3x²−y²)", 3, (x, y) => y * (3 * x * x - y * y)],
    ],
  ];
const states = [];
for (let n = 1; n <= 4; n++)
  for (let l = 0; l < n; l++)
    for (const [suffix, m, angular] of shapes[l]) {
      const base = n + families[l],
        name = base + suffix;
      states.push({
        n,
        l,
        m,
        angular,
        base,
        name,
        suffix,
        label: base + "<sub>" + suffix + "</sub>",
        index: states.length,
      });
    }
function radial(s) {
  if (s.rad) return s.rad;
  const { n, l } = s,
    cdf = [],
    roots = [],
    density = [],
    dr = Math.max(12, n * n * 5) / 3000;
  let prev = 1,
    sum = 0,
    maximum = 0;
  for (let i = 0; i <= 3000; i++) {
    const t = (2 * i * dr) / n,
      a = 2 * l + 1;
    let u = 0,
      v = 1;
    for (let j = 1; j <= n - l - 1; j++)
      [u, v] = [v, ((2 * j - 1 + a - t) * v - (j - 1 + a) * u) / j];
    if (prev * v < 0) roots.push(i * dr);
    if (v) prev = v;
    let p = t ** (2 * l + 2) * Math.exp(-t) * v * v;
    maximum = Math.max(maximum, p);
    density.push(p);
    sum += (p + (density[i - 1] || 0)) / 2;
    cdf.push(sum);
  }
  return (s.rad = {
    cdf,
    roots,
    density,
    maximum,
    sum,
    dr,
    radius: dr * cdf.findIndex((x) => x >= sum * 0.956),
  });
}
function sample(s, N, seed = 742 + s.index) {
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { cdf, roots, sum, dr, radius } = radial(s),
    data = new Float32Array(N * 4);
  for (let i = 0; i < data.length;) {
    let z = 2 * random() - 1,
      phi = 6.2831853 * random(),
      h = Math.sqrt(1 - z * z),
      x = h * Math.cos(phi),
      y = h * Math.sin(phi),
      a = s.angular(x, y, z);
    if (random() > a * a) continue;
    let lo = 0,
      hi = 3000,
      t = random() * sum;
    while (lo < hi) {
      let mid = (lo + hi) >> 1;
      if (cdf[mid] < t) lo = mid + 1;
      else hi = mid;
    }
    let r = lo * dr;
    for (let node of roots) if (r > node) a = -a;
    r /= radius;
    data[i++] = r * x;
    data[i++] = r * y;
    data[i++] = r * z;
    data[i++] =
      Math.sign(a) *
      (0.00001 +
        Math.pow(Math.abs(a), s.l >= 2 && s.m === 0 ? 0.5 : 1.55) *
          Math.max(0, Math.min(1, (1.12 - r) * 2.8)));
  }
  return data;
}
function matrix(ax, ay, az) {
  const a = Math.cos(ax),
    b = Math.sin(ax),
    c = Math.cos(ay),
    d = Math.sin(ay),
    e = Math.cos(az),
    f = Math.sin(az);
  return [
    e * c - f * b * d,
    -f * a,
    e * d + f * b * c,
    f * c + e * b * d,
    e * a,
    f * d - e * b * c,
    -a * d,
    b,
    a * c,
  ];
}
function render(canvas, data, M, R, mini = false, cut = null, fast = false) {
  const w = canvas.width,
    h = canvas.height,
    len = w * h,
    ctx = canvas.getContext("2d");
  let cache = canvas.cache;
  if (!cache || cache.len !== len)
    cache = canvas.cache = {
      len,
      p: new Float32Array(len * 2),
      im: ctx.createImageData(w, h),
    };
  const { p, im } = cache;
  p.fill(0);
  const count = fast ? Math.min(380000, data.length) : data.length;
  for (let i = 0; i < count; i += 4) {
    let x = data[i],
      y = data[i + 1],
      z = data[i + 2];
    if (cut && Math.abs(data[i + cut.axis] - cut.pos) > 0.045) continue;
    let X = w * 0.5 + R * (x * M[0] + y * M[1] + z * M[2]),
      Y = h * 0.5 - R * (x * M[3] + y * M[4] + z * M[5]);
    if (X < 0 || Y < 0 || X >= w - 1 || Y >= h - 1) continue;
    let j = (Y | 0) * w + (X | 0) + (data[i + 3] < 0 ? len : 0),
      dx = X % 1,
      dy = Y % 1;
    let k =
      Math.abs(data[i + 3]) *
      (cut ? 4 : 1) *
      (1 + 0.4 * (x * M[6] + y * M[7] + z * M[8])) *
      (i % 28 === 0 ? 2.6 : 0.78);
    p[j] += k * (1 - dx) * (1 - dy);
    p[j + 1] += k * dx * (1 - dy);
    p[j + w] += k * (1 - dx) * dy;
    p[j + w + 1] += k * dx * dy;
  }
  const scale = ((R * R * 4) / count) * (mini ? 1.45 : 1.6),
    pixels = im.data;
  for (let j = 0, i = 0; j < len; j++, i += 4) {
    let u = p[j] * scale,
      v = p[j + len] * scale;
    if (!u && !v) {
      pixels[i + 3] = 0;
      continue;
    }
    let a = u + v,
      t = u / a;
    pixels[i] = Math.min(255, 125 + a * 53) * (1 - t) + 255 * t;
    pixels[i + 1] =
      Math.min(245, 68 + a * 49) * (1 - t) + Math.min(245, 87 + a * 62) * t;
    pixels[i + 2] = 255 * (1 - t) + Math.min(220, 37 + a * 49) * t;
    pixels[i + 3] = 255 * (a / (a + 0.46));
  }
  ctx.putImageData(im, 0, 0);
  if (!mini) {
    const haze = document.querySelector("#haze");
    if (haze.width !== w >> 2 || haze.height !== h >> 2) {
      haze.width = w >> 2;
      haze.height = h >> 2;
    }
    const hc = haze.getContext("2d");
    hc.clearRect(0, 0, haze.width, haze.height);
    hc.drawImage(canvas, 0, 0, haze.width, haze.height);
  }
}
function thumb(s) {
  if (!s.icon) {
    const c = document.createElement("canvas");
    c.width = 144;
    c.height = 120;
    render(c, sample(s, 26000), matrix(0.65, -0.46, 0.08), 58, true);
    s.icon = c.toDataURL();
  }
  return '<img draggable="false" alt="" src="' + s.icon + '">';
}
