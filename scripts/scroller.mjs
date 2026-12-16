import { chromium } from "playwright";
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto("http://localhost:3200/", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.locator("textarea:visible").first().waitFor({ state: "visible", timeout: 60000 });
const box = p.locator("textarea:visible").first();
await box.click(); await box.type("Draft a reminder for ORD-1041", { delay: 5 }); await p.keyboard.press("Enter");
await p.waitForTimeout(4000);
const out = await p.evaluate(() => {
  const el = document.querySelector(".openui-agent-thread-messages");
  const chain = [];
  let n = el;
  while (n && n !== document.body) {
    const cs = getComputedStyle(n);
    chain.push({ cls: (n.className || "").toString().slice(0, 48), sh: n.scrollHeight, ch: n.clientHeight, st: n.scrollTop, ov: cs.overflowY, pb: cs.paddingBottom });
    n = n.parentElement;
  }
  return chain;
});
console.log(JSON.stringify(out, null, 1));
await b.close();
