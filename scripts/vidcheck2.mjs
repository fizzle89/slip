import { chromium } from "playwright";
const b = await chromium.launch();
for (const mode of ["plain-context", "video-context"]) {
  const ctx = await b.newContext(mode === "video-context" ? { viewport: { width: 1440, height: 900 }, recordVideo: { dir: "/tmp/vid3", size: { width: 1440, height: 900 } } } : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await p.waitForTimeout(6000);
  const txt = (await p.locator("body").innerText()).replace(/\n/g, " | ").slice(0, 120);
  console.log(mode, "->", JSON.stringify(txt));
  await ctx.close();
}
await b.close();
