import { chromium } from "playwright";
import fs from "node:fs";

const dir = "/tmp/vid2";
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const b = await chromium.launch();
const ctx = await b.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir, size: { width: 1440, height: 900 } },
});
const p = await ctx.newPage();
const tap = async (loc, label) => {
  try {
    await loc.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
    await loc.click({ force: true, timeout: 15000 });
    console.log("tapped", label);
  } catch (e) {
    console.log("tap failed", label, String(e).slice(0, 80));
  }
};
const marks = [];
const shot = async (name) => {
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    const box = document.querySelector(".openui-agent-thread-messages");
    const last = box && box.lastElementChild;
    if (last) last.scrollIntoView({ block: "start" });
  }).catch(() => {});
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${dir}/beat-${name}.png` });
  await p.waitForTimeout(6000);
  marks.push(name);
  console.log("beat", name);
};

await p.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 90000 });
await p.locator("textarea:visible").first().waitFor({ timeout: 90000 });
await p.waitForTimeout(2000);
await shot("welcome");

const ask = async (text, name, wait) => {
  const box = p.locator("textarea:visible").first();
  await box.click({ timeout: 60000 });
  await box.type(text, { delay: 45 });
  await p.keyboard.press("Enter");
  await p.waitForTimeout(wait);
  await shot(name);
};

await ask("Who owes me this week?", "board", 24000);
await tap(p.getByRole("button", { name: /^Remind$/ }).first(), "remind");
await p.waitForTimeout(24000);
await shot("reminder");
await ask("Show me ORD-1041", "slip", 24000);
await tap(p.getByRole("button", { name: /Record payment/i }).first(), "record-payment");
await p.waitForTimeout(24000);
await shot("form");
await tap(p.getByRole("button", { name: /^(Record|Save|Add)\b/i }).last(), "submit");
await p.waitForTimeout(26000);
await shot("settled");
await ask("How did November go?", "month", 26000);
await p.waitForTimeout(1500);

fs.writeFileSync(`${dir}/marks.json`, JSON.stringify({ marks }, null, 1));
await ctx.close();
await b.close();
console.log("video:", fs.readdirSync(dir).filter((f) => f.endsWith(".webm")).join(","));
