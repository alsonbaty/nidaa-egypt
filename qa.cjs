const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    p.setDefaultTimeout(5500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:5180");
    const snap = async (name) => {
      await p.waitForTimeout(600);
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth),
        p.viewportSize().width,
      );
      await p.screenshot({ path: "qa-" + name + ".jpg", quality: 80 });
      console.log(
        name,
        await p.evaluate(() => [
          document.body.scrollWidth,
          document.querySelector("h1")?.getBoundingClientRect().top,
          document.querySelector(".gem")?.className,
        ]),
      );
    };
    await p.waitForTimeout(1600);
    assert.equal(await p.getAttribute("html", "lang"), "ar");
    await snap("ar");
    await p.click(".lang");
    await snap("desktop");
    await p.click(".lang");
    await p.setViewportSize({ width: 390, height: 844 });
    await snap("mobile");
    await p.click(".lang");
    await snap("mobileEn");
    await p.click(".base button");
    await p.waitForSelector("video");
    await p.keyboard.press("Escape");
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.click('nav a[href="#how"]');
    await p.waitForTimeout(1800);
    await snap("map");
    await p.click(".step:nth-child(4) button");
    await p.waitForTimeout(350);
    assert.equal(
      await p.getAttribute(".step:nth-child(4) button", "aria-expanded"),
      "true",
    );
    await p.click("#network .pill");
    await p
      .locator("#network")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await p.waitForSelector('#network [data-stage="3"]');
    await snap("network");
    await p.click("#network .map button:nth-of-type(3)");
    assert.ok(
      (await p.textContent("#network .mapInfo")).includes("Potential donor"),
    );
    await p.click(".groups button:last-child");
    await p
      .locator("#download")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    assert.match(
      await p.textContent("#types p[aria-live]"),
      /^O-/,
    );
    await p.click(".tabs button:last-child");
    assert.equal(await p.getAttribute(".phone img", "src"), "/app/points.webp");
    for (const a of await p.locator(".stores a").all()) {
      const r = await p.request.get(await a.evaluate((e) => e.href));
      assert.equal((await r.body()).subarray(0, 2).toString(), "PK");
    }
    await p
      .locator("#download")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await snap("app");
    await p.click(".chapters button:nth-child(3)");
    await p.waitForTimeout(800);
    assert.ok(
      await p
        .locator("video")
        .evaluate((v) => v.currentTime >= 29 && !v.paused),
    );
    await p.keyboard.press("Escape");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.setViewportSize({ width: 340, height: 740 });
    await p.reload();
    await p.click(".menu");
    await p.click('nav a[href="#network"]');
    await p.waitForTimeout(500);
    assert.equal(await p.locator(".gem canvas").count(), 0);
    assert.deepEqual(errors, []);
    console.log("Checks passed");
  } finally {
    await b.close();
  }
})();
