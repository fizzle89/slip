import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 2 });
p.on("console", (m) => { if (m.type() === "error") console.log("PAGE ERR:", m.text().slice(0, 200)); });
await p.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(1200);
await p.getByPlaceholder("Ask anything...").first().fill("Show me ORD-1041");
await p.keyboard.press("Enter");
await p.waitForTimeout(24000);
await p.getByRole("button", { name: /Record payment/i }).first().click();
await p.waitForTimeout(24000);
await p.screenshot({ path: "/tmp/s4-form.png" });
const submit = p.getByRole("button", { name: /Record GH/i }).first();
if (await submit.count()) { await submit.click(); await p.waitForTimeout(26000); }
await p.screenshot({ path: "/tmp/s5-paid.png" });
console.log("done");
await b.close();
