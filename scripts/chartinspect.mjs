import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
await p.goto("http://localhost:3000/preview", { waitUntil: "networkidle" });
await p.waitForTimeout(2500);
const info = await p.evaluate(() => {
  const rects = [...document.querySelectorAll("svg rect, svg path")].filter((el) => {
    const c = getComputedStyle(el).fill;
    return c && c !== "none" && c !== "rgba(0, 0, 0, 0)";
  });
  const sample = rects.slice(0, 6).map((el) => ({
    tag: el.tagName, cls: el.getAttribute("class"), fill: getComputedStyle(el).fill,
    attrFill: el.getAttribute("fill"), style: el.getAttribute("style"),
  }));
  const bodyVars = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules] } catch { return [] } })
    .filter((r) => r.cssText && r.cssText.includes("--openui-chart")).slice(0, 5).map((r) => r.cssText.slice(0, 120));
  return { sample, bodyVars, bodyStyleChart: getComputedStyle(document.body).getPropertyValue("--openui-chart-1") };
});
console.log(JSON.stringify(info, null, 1));
await b.close();
