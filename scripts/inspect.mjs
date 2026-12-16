import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await p.getByText("Who owes me this week?").first().click();
await p.waitForTimeout(8000);
const info = await p.evaluate(() => {
  const side = document.querySelector('[class*="sidebar"], aside');
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Remind all");
  const cs = btn ? getComputedStyle(btn) : null;
  const root = getComputedStyle(document.body);
  return {
    sidebarClass: side?.className,
    sidebarWidth: side ? getComputedStyle(side).width : null,
    asideHTML: side ? side.outerHTML.slice(0, 400) : null,
    btnBg: cs?.backgroundColor,
    btnColor: cs?.color,
    vars: ["--openui-interactive-accent-default","--openui-inverted-background","--openui-text-white","--openui-background"].map((v) => `${v}=${root.getPropertyValue(v)}`),
  };
});
console.log(JSON.stringify(info, null, 2));
await b.close();
