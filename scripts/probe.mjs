import { chromium } from "playwright";
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto("http://localhost:3200/", { waitUntil: "networkidle", timeout: 90000 });
await p.locator("textarea:visible").first().waitFor({ timeout: 60000 });
const box = p.locator("textarea:visible").first();
await box.click();
await box.type("Who owes me this week?", { delay: 10 });
await p.keyboard.press("Enter");
for (let i = 0; i < 12; i++) {
  await p.waitForTimeout(400);
  const snap = await p.evaluate(() => {
    const busy = [...document.querySelectorAll("[aria-busy='true']")].map((e) => e.className.toString().slice(0, 60));
    const thread = document.querySelector(".openui-agent-thread-messages");
    const last = thread && thread.lastElementChild;
    return {
      busy,
      busyCount: busy.length,
      threadText: thread ? thread.innerText.length : -1,
      lastCls: last ? last.className.toString().slice(0, 70) : null,
      lastText: last ? last.innerText.slice(0, 60).replace(/\n/g, "|") : null,
      hasWorking: document.body.innerText.includes("Working"),
    };
  });
  console.log(i, JSON.stringify(snap));
}
await b.close();
