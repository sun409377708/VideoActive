// Run against a locally started FrameLab. This test does not call Codex or create projects.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(8000);
    await page.goto("http://127.0.0.1:8741/");
    await page.locator(".shot.chosen").waitFor();
    await page.waitForTimeout(650);
    const count = await page.locator(".shot").count();
    if (count > 1) {
      await page.locator(".shot").nth(1).click();
      assert.equal(await page.locator(".shot.chosen .no").innerText(), "02");
      await page.locator(".shot").first().click();
    }
    if (count < 30) {
      await page.locator(".addshot").click();
      assert.equal(await page.locator(".shot").count(), count + 1);
      await page.locator("[title=撤销]").click();
      assert.equal(await page.locator(".shot").count(), count);
    }
    await page.locator(".play").click();
    await page.waitForTimeout(460);
    await page.locator(".play").click();
    assert.notEqual(await page.locator(".time em").innerText(), "00:00:00");
    for (const [width, height] of [
      [1440, 900],
      [1240, 760],
      [960, 800],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
    }
    await page.locator(".ai").click();
    await page.locator(".dialog textarea").waitFor();
    await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    console.log("FrameLab smoke test passed");
  } finally {
    await browser.close();
  }
})();
