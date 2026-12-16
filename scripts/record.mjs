// Records a real session for the demo video and writes the time of each beat.
import { chromium } from "playwright";
import fs from "node:fs";

const dir = "/tmp/vid";
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const b = await chromium.launch();
const ctx = await b.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir, size: { width: 1440, height: 900 } },
});
const p = await ctx.newPage();
const t0 = Date.now();
const marks = [];
const mark = (name) => { marks.push({ name, t: (Date.now() - t0) / 1000 }); console.log(name, ((Date.now() - t0) / 1000).toFixed(1)); };

await p.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 90000 });
await p.getByPlaceholder("Ask anything...").first().waitFor({ timeout: 90000 });
await p.waitForTimeout(2500);
mark("welcome");

const ask = async (text, name, wait) => {
  const box = p.getByPlaceholder("Ask anything...").first();
  await box.click({ timeout: 60000 });
  await box.type(text, { delay: 45 });
  mark(name + "-typed");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(wait);
  mark(name + "-done");
};

await ask("Who owes me this week?", "board", 22000);
await p.getByRole("button", { name: /^Remind$/ }).first().click({ timeout: 60000 });
mark("remind-click");
await p.waitForTimeout(22000);
mark("reminder-done");
await ask("Show me ORD-1041", "slip", 20000);
await p.getByRole("button", { name: /Record payment/i }).first().click({ timeout: 60000 });
mark("pay-click");
await p.waitForTimeout(22000);
mark("payform-done");
const submit = p.getByRole("button", { name: /^(Record|Save|Add)\b/i }).last();
await submit.click({ timeout: 60000 });
mark("pay-submit");
await p.waitForTimeout(24000);
mark("settled-done");
await ask("How did November go?", "month", 22000);
await p.waitForTimeout(2500);
mark("end");

fs.writeFileSync(`${dir}/marks.json`, JSON.stringify({ marks }, null, 1));
await ctx.close();
await b.close();
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".webm"));
console.log("video:", files.join(","));
