import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 2 });
await p.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(1200);
const ask = async (text, out, wait = 26000) => {
  await p.getByPlaceholder("Ask anything...").first().fill(text);
  await p.keyboard.press("Enter");
  await p.waitForTimeout(wait);
  await p.screenshot({ path: out });
  console.log("shot", out);
};
await ask("Draft a reminder for ORD-1044", "/tmp/s6-remind.png");
await ask("How did November go?", "/tmp/s7-month.png");
await b.close();
