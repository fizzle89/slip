import { chromium } from "playwright";
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto("http://localhost:3000/", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.locator("textarea:visible").first().waitFor({ state: "visible", timeout: 60000 });
const box = p.locator("textarea:visible").first();
await box.click();
await box.type("How did November go?", { delay: 5 });
await p.keyboard.press("Enter");
for (let i = 0; i < 40; i++) {
  await p.waitForTimeout(1000);
  const t = await p.evaluate(() => document.body.innerText);
  if (t.includes("Average") && !t.includes("Working")) break;
}
await p.waitForTimeout(1500);
const vis = await p.evaluate(() => {
  const el = document.querySelector(".openui-default-legend-list");
  return el ? getComputedStyle(el).display : "absent";
});
console.log("legend display:", vis);
await p.evaluate(() => {
  const box = document.querySelector(".openui-agent-thread-scroll-area");
  const msgs = document.querySelector(".openui-agent-thread-messages");
  const last = msgs && msgs.lastElementChild;
  if (!last) return;
  for (let i = 0; i < 2; i++) {
    const gap = last.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTop = Math.max(0, box.scrollTop + gap - 8);
  }
});
await p.waitForTimeout(500);
await p.screenshot({ path: "/tmp/month-check.png" });
await b.close();
