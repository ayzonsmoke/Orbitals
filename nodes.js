// Nodal surfaces of real harmonics. Azimuthal zeros give m meridional
// planes. The associated Legendre factor supplies the remaining zeros.
function surfaces(s) {
  const planes = [],
    cones = [];
  if (s.m) {
    const sine =
      s.suffix.startsWith("y") || s.suffix === "xy" || s.suffix === "xyz";
    for (let i = 0; i < s.m; i++)
      planes.push((Math.PI * (i + (sine ? 0 : 0.5))) / s.m);
  }
  const k = s.l - s.m;
  if (k >= 2)
    cones.push(Math.sqrt(s.l === 2 ? 1 / 3 : s.m === 0 ? 3 / 5 : 1 / 5));
  return { planes, cones, equator: k % 2 === 1 };
}
function drawNodes(ctx, s, M, R, d) {
  const { planes, cones, equator } = surfaces(s),
    tau = 2 * Math.PI;
  ctx.save();
  ctx.setLineDash([]);
  ctx.lineWidth = 1.1 * d;
  ctx.shadowColor = "#14222d";
  ctx.shadowBlur = 4 * d;
  function vertex(x, y, z) {
    ctx.lineTo(
      R * (x * M[0] + y * M[1] + z * M[2]),
      -R * (x * M[3] + y * M[4] + z * M[5]),
    );
  }
  function ring(fn, alpha = 0.73, fill = false) {
    ctx.beginPath();
    for (let j = 0; j <= 96; j++) {
      const t = (tau * j) / 96;
      vertex(...fn(Math.cos(t), Math.sin(t)));
    }
    ctx.closePath();
    ctx.strokeStyle = "rgba(126,246,232," + alpha + ")";
    ctx.stroke();
    if (fill) {
      ctx.fillStyle = "#68f8e813";
      ctx.fill();
    }
  }
  for (const t of planes) {
    const x = Math.cos(t),
      y = Math.sin(t);
    ring((a, b) => [x * a, y * a, b], 0.8, true);
    for (const scale of [0.33, 0.66])
      ring((a, b) => [x * a * scale, y * a * scale, b * scale], 0.21);
  }
  if (equator) {
    ring((a, b) => [a, b, 0], 0.8, true);
    for (const scale of [0.33, 0.66])
      ring((a, b) => [a * scale, b * scale, 0], 0.21);
  }
  for (const c of cones) {
    const r = Math.sqrt(1 - c * c);
    for (const z of [c, -c]) {
      for (const h of [0.33, 0.66, 1])
        ring((a, b) => [a * r * h, b * r * h, z * h], h === 1 ? 0.8 : 0.32);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        ctx.moveTo(0, 0);
        vertex(r * Math.cos((tau * i) / 16), r * Math.sin((tau * i) / 16), z);
      }
      ctx.strokeStyle = "#7ef6e84a";
      ctx.stroke();
    }
  }
  const { roots, radius } = radial(s);
  for (let r of roots) {
    r /= radius;
    ctx.beginPath();
    ctx.arc(0, 0, R * r, 0, tau);
    ctx.strokeStyle = "#8affee";
    ctx.stroke();
    ring((a, b) => [r * a, r * b, 0], 0.44);
    ring((a, b) => [0, r * a, r * b], 0.44);
    ring((a, b) => [r * a, 0, r * b], 0.44);
  }
  ctx.restore();
}
function nodeCaption(s) {
  const { planes, cones, equator } = surfaces(s);
  const items = [
    [planes.length + Number(equator), "plane"],
    [cones.length * 2, "cone"],
    [radial(s).roots.length, "sphere"],
  ];
  return (
    items
      .filter(([n]) => n)
      .map(([n, v]) => n + " " + v + (n === 1 ? "" : "s"))
      .join(" · ") || "No nodes in 1s"
  );
}
