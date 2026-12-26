const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage(),
      errs = [];
    p.setDefaultTimeout(3000);
    p.on("pageerror", (e) => {
      errs.push(e);
      console.log(e);
    });
    await p.goto(
      require("url").pathToFileURL(
        __dirname + "/" + (process.argv[2] || "index.html"),
      ).href,
    );
    const click = (q) => p.click(q),
      shot = async (name, w = 1280) => {
        await p.setViewportSize({ width: w, height: w < 600 ? 844 : 800 });
        await p.waitForTimeout(120);
        await p.screenshot({
          path: "work/orbitals-qa/" + name + ".png",
          fullPage: true,
        });
      };
    await shot("home");
    await click("#nodes");
    await shot("nodes");
    await shot("nodes-small", 375);
    await p.evaluate(() => {
      for (let s of states) {
        choose(s.index);
        if ($("#nodeKey").hidden) throw Error("missing overlay");
      }
      choose(9);
    });
    await shot("cones", 390);
    await click("#nodes");
    await p.evaluate(() => choose(11));
    await click(".compareLink");
    await shot("compare");
    await shot("mobile", 390);
    await click("#detectTab");
    await click("#run");
    await click("#speed");
    await p.waitForTimeout(2700);
    await shot("mobhit", 390);
    await shot("detect");
    await p.waitForFunction(() => hits === 100000);
    assert.ok(
      await p.evaluate(
        () =>
          Math.abs(
            observed[hits] / hits -
              probAt(
                states[detectedId],
                threshold * radial(states[detectedId]).radius,
              ),
          ) < 0.015,
      ),
    );
    const [dl] = await Promise.all([p.waitForEvent("download"), click("#csv")]);
    const lines = require("node:fs")
      .readFileSync(await dl.path(), "utf8")
      .split("\r\n");
    assert.equal(lines.length, 100001);
    assert.equal(
      lines.slice(1).reduce((n, l) => n + Number(l.split(",").at(-1)), 0),
      await p.evaluate(() => observed[hits]),
    );
    await click("#compareTab");
    await click(".pairActions button:nth-child(2)");
    await shot("grow");
    await click(".pick");
    await click("dialog .tile:nth-child(2)");
    await click(".jump");
    await click("[data-mode=quiz]");
    for (let i = 0; i < 5; i++) {
      await click("#answers button");
      await click("#info .action");
    }
    await shot("review");
    await click("dialog .action");
    assert.equal(await p.evaluate(() => score), 0);
    await click("[data-mode=build]");
    await p.evaluate(() => {
      for (let i = 1; i <= 18; i++) {
        startAtom(i);
        for (let j = 0; j < i; j++) place(...expected());
        if (history.length !== i) throw Error(i);
      }
    });
    for (const width of [320, 360, 390, 540, 768, 850, 960, 1100, 1360]) {
      await p.setViewportSize({ width, height: 780 });
      await p.waitForFunction(w=>innerWidth===w,width);
      for (const mode of ["explore", "lab", "build", "quiz"]) {
        await p.evaluate((m) => switchMode(m), mode);
        console.log(mode,width,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,Array.from(document.querySelectorAll("body *")).filter(x=>x.getBoundingClientRect().right>innerWidth).map(x=>x.tagName+" "+x.id+" "+x.getBoundingClientRect().right)]));assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          mode + " at " + width,
        );
      }
    }
    assert.deepEqual(errs, []);
  } finally {
    await b.close();
  }
})();
