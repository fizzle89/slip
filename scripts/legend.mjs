import { chromium } from "playwright";
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto("http://localhost:3000/", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.locator("textarea:visible").first().waitFor({ state: "visible", timeout: 60000 });
const box = p.locator("textarea:visible").first();
await box.click(); await box.type("How did November go?", { delay: 5 }); await p.keyboard.press("Enter");
for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); const t = await p.evaluate(() => document.body.innerText); if (t.includes("Average") && !t.includes("Working")) break; }
await p.waitForTimeout(1500);
const out = await p.evaluate(() => {
  const hits = [];
  document.querySelectorAll("*").forEach((e) => {
    const t = (e.textContent || "").trim();
    if (t === "collected" && e.children.length === 0) {
      let n = e, chain = [];
      for (let i = 0; i < 4 && n; i++) { chain.push((n.className || "").toString().slice(0, 70)); n = n.parentElement; }
      hits.push(chain);
    }
  });
  return hits;
});
console.log(JSON.stringify(out, null, 1));
await b.close();
