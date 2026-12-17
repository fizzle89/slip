// Records the Slip demo. Waits for the answer to actually finish (the shell shows
// "Working" while it streams), scrolls the newest answer to the top, screenshots,
// then holds six seconds so the cut can hold backward into the finished screen.
import { chromium } from "playwright";
import fs from "node:fs";

const OUT = process.env.OUT_DIR || "/tmp/vid2";
const HOLD = Number(process.env.HOLD_MS || 6000);
const URL = process.env.APP_URL || "http://localhost:3000/";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const b = await chromium.launch();
const ctx = await b.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: OUT, size: { width: 1440, height: 900 } },
});
const p = await ctx.newPage();
const t0 = Date.now();
const beats = [];

// A beat is only ready when its answer is actually complete. The "Working" label
// disappears between a tool call and the program that follows it, so the stream's
// own end is the reliable signal: count in-flight /api/chat requests.
let inflight = 0;
const isChat = (url) => url.includes("/api/chat");
p.on("request", (r) => { if (isChat(r.url())) inflight++; });
p.on("requestfinished", (r) => { if (isChat(r.url())) inflight = Math.max(0, inflight - 1); });
p.on("requestfailed", (r) => { if (isChat(r.url())) inflight = Math.max(0, inflight - 1); });

const idle = async (maxMs = 120000) => {
  const start = Date.now();
  let prev = -1, stable = 0;
  while (Date.now() - start < maxMs) {
    const s = await p.evaluate(() => {
      const thread = document.querySelector(".openui-agent-thread-messages");
      return {
        working: document.body.innerText.includes("Working"),
        len: thread ? thread.innerText.length : -1,
      };
    });
    // No thread yet means the welcome screen: nothing is streaming.
    if (!s.working && inflight === 0 && (s.len === -1 || s.len === prev)) {
      if (++stable >= 6) return Date.now() - t0;
    } else stable = 0;
    prev = s.len;
    await p.waitForTimeout(250);
  }
  return -1;
};

const shot = async (name) => {
  const readyAt = await idle();
  if (readyAt < 0) console.log("WARN idle timeout at", name);
  const pinTop = () => p.evaluate(() => {
    // The scroller is .openui-agent-thread-scroll-area; the messages div inside it
    // does not scroll at all.
    const box = document.querySelector(".openui-agent-thread-scroll-area");
    const msgs = document.querySelector(".openui-agent-thread-messages");
    if (!box || !msgs) return;
    const last = msgs.lastElementChild;
    if (!last) return;
    // Put the newest answer's top edge 8px under the thread's top edge, so the
    // question above it never shows as a cropped strip.
    // Relative correction, twice: whatever the current offset, nudge by the
    // measured gap until the newest answer's top edge sits 8px below the thread top.
    for (let i = 0; i < 2; i++) {
      const gap = last.getBoundingClientRect().top - box.getBoundingClientRect().top;
      box.scrollTop = Math.max(0, box.scrollTop + gap - 8);
    }
  }).catch(() => {});

  // The thread re-asserts its own scroll to the bottom whenever the answer
  // re-renders, so pin the top again just before the shot and through the hold.
  await pinTop();
  await p.waitForTimeout(500);
  await pinTop();
  const shotAt = Date.now() - t0;
  await p.screenshot({ path: `${OUT}/beat-${name}.png` });
  beats.push({ name, readyAt, shotAt });
  console.log("beat", name, "ready", readyAt, "shot", shotAt);
  for (let i = 0; i < Math.round(HOLD / 200); i++) { await p.waitForTimeout(200); await pinTop(); }
};

const tap = async (loc, label) => {
  try {
    await loc.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
    await loc.click({ force: true, timeout: 20000 });
    console.log("tapped", label, Date.now() - t0);
  } catch (e) {
    console.log("TAP FAILED", label, String(e).slice(0, 120));
  }
};

await p.goto(URL, { waitUntil: "domcontentloaded", timeout: 120000 });
await p.locator("textarea:visible").first().waitFor({ state: "visible", timeout: 120000 });
await p.waitForTimeout(1500);
// Recording only: enough room under the newest answer that it can scroll to the
// top of the thread, so a beat never opens on a strip of the screen before it.
await p.addStyleTag({ content: ".openui-agent-thread-scroll-area{padding-bottom:72vh !important}" });
await p.waitForTimeout(2000);
await shot("welcome");

const ask = async (text, name) => {
  const box = p.locator("textarea:visible").first();
  await box.click({ timeout: 60000 });
  await box.type(text, { delay: 40 });
  await p.keyboard.press("Enter");
  await shot(name);
};

await ask("Who owes me this week?", "board");
await tap(p.getByRole("button", { name: /^Remind$/ }).first(), "remind");
await shot("reminder");
await ask("Show me ORD-1041", "slip");
await tap(p.getByRole("button", { name: /Record payment/i }).first(), "record-payment");
await shot("form");
await tap(p.getByRole("button", { name: /^(Record|Save|Add)\b/i }).last(), "submit");
await shot("settled");
await ask("How did November go?", "month");

fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify({ beats }, null, 1));
await ctx.close();
await b.close();
console.log("video:", fs.readdirSync(OUT).filter((f) => f.endsWith(".webm")).join(","));
