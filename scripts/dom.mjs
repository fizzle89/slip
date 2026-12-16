import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await p.locator("textarea:visible").first().waitFor({ timeout: 60000 });
await p.locator("textarea:visible").first().click();
await p.locator("textarea:visible").first().type("Show me ORD-1041");
await p.keyboard.press("Enter");
await p.waitForTimeout(22000);
const info = await p.evaluate(() => {
  const cands = [...document.querySelectorAll("div,section,article")].filter((el) => {
    const s = getComputedStyle(el);
    return (s.overflowY === "auto" || s.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 50;
  }).map((el) => ({ cls: el.className, sh: el.scrollHeight, ch: el.clientHeight }));
  const msgish = [...document.querySelectorAll("[class*=message]")].slice(0, 8).map((el) => el.className).filter(Boolean);
  return { scrollers: cands.slice(0, 4), msgish };
});
console.log(JSON.stringify(info, null, 1));
await b.close();
