// Local OpenAI-compatible model for UI work: streams a canned OpenUI Lang
// program chosen by the last user message. Not part of the app.
import http from "node:http";

const BOARD = `root = Col([head, board, foot])
head = Card([Row([Col([Caption("Still owed"), Title("GH₵4,280", "2xl")], 2), Badge("7 orders", "warning")], 3, "end", "between")], "soft")
board = Table(["Customer", "Order", "Owed", "Late", ""], rows)
rows = [r1, r2, r3, r4]
r1 = ["Ama Mensah", "ORD-1041", "GH₵840", "21 days", a1]
r2 = ["Kojo Boateng", "ORD-1044", "GH₵560", "12 days", a2]
r3 = ["Efua Owusu", "ORD-1049", "GH₵540", "6 days", a3]
r4 = ["Yaa Asantewaa", "ORD-1052", "GH₵1,010", "2 days", a4]
a1 = Button("Remind", @ToAssistant("Draft a reminder for ORD-1041"), "soft", null, "sm")
a2 = Button("Remind", @ToAssistant("Draft a reminder for ORD-1044"), "soft", null, "sm")
a3 = Button("Remind", @ToAssistant("Draft a reminder for ORD-1049"), "soft", null, "sm")
a4 = Button("Remind", @ToAssistant("Draft a reminder for ORD-1052"), "soft", null, "sm")
foot = Row([Button("Remind all", @ToAssistant("Draft reminders for every overdue order"), "solid"), Button("14+ days only", @ToAssistant("Show only the orders more than 14 days late"), "ghost")], 3)`;

const SLIP = `root = Col([head, items, money, actions])
head = Row([Col([Title("ORD-1041", "lg"), Caption("Ama Mensah · 12 Nov")], 2), Badge("21 days late", "danger")], 3, "start", "between")
items = Card([List([ListItem("2 × Kente scarf", "GH₵900"), ListItem("1 × Beaded bag", "GH₵340")], "none")])
money = Card([Col([Row([Caption("Total"), Spacer(), Text("GH₵1,240", "sm", null, "medium")], 2), Row([Caption("Paid"), Spacer(), Text("GH₵400", "sm", null, "medium")], 2), Divider(), Row([Text("Still owed", "sm", null, "semibold"), Spacer(), Text("GH₵840", "md", null, "semibold")], 2)], 2)], "soft")
actions = Row([Button("Record payment", @ToAssistant("Record a payment on ORD-1041"), "solid"), Button("Send reminder", @ToAssistant("Draft a reminder for ORD-1041"), "outline")], 3)`;

const REMIND = `root = Col([head, msg, actions])
head = Row([Col([Title("Reminder", "lg"), Caption("Ama Mensah · ORD-1041 · GH₵840")], 2), Badge("21 days late", "danger")], 3, "start", "between")
msg = Quote("Good afternoon Ama! It's ORD-1041 from Nhyira Textiles, GH₵840 still open. No rush if you're sorting it this week, but if you can send it by MoMo today I'll mark it off. Thank you!")
actions = Row([Button("Send on WhatsApp", @OpenUrl("https://wa.me/233245510182"), "solid"), Button("Firmer", @ToAssistant("Draft a firmer reminder for ORD-1041"), "outline"), Button("Mark reminded", @ToAssistant("Mark ORD-1041 reminded"), "ghost")], 3, null, "start", true)`;

const MONTH = `root = Col([head, kpis, chart, note])
head = Col([Title("November", "lg"), Caption("1–30 Nov · 41 orders")], 2)
kpis = Row([k1, k2, k3], 3)
k1 = Card([Col([Caption("Collected"), Title("GH₵12,940", "xl")], 2)], "soft")
k2 = Card([Col([Caption("Still owed"), Title("GH₵4,280", "xl")], 2)], "soft")
k3 = Card([Col([Caption("Average order"), Title("GH₵421", "xl")], 2)], "soft")
chart = Chart("bar", data, "week", ["collected"])
data = [{week: "W1", collected: 2100}, {week: "W2", collected: 3400}, {week: "W3", collected: 2600}, {week: "W4", collected: 4840}]
note = Text("Your best week was the last one, mostly Ama Mensah's two big orders.")`;

function pick(text) {
  const t = (text || "").toLowerCase();
  if (t.includes("remind") || t.includes("firm")) return REMIND;
  if (t.includes("month") || t.includes("november")) return MONTH;
  if (t.includes("ord-")) return SLIP;
  return BOARD;
}

const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    let last = "";
    try {
      const parsed = JSON.parse(body);
      const msgs = parsed.messages || [];
      const user = [...msgs].reverse().find((m) => m.role === "user");
      last = typeof user?.content === "string" ? user.content : JSON.stringify(user?.content ?? "");
    } catch {}
    const program = pick(last);
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
    const id = "chatcmpl-mock";
    const words = program.match(/\s*\S+/g) || [];
    let i = 0;
    const tick = setInterval(() => {
      if (i >= words.length) {
        clearInterval(tick);
        res.write(`data: ${JSON.stringify({ id, object: "chat.completion.chunk", choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
        return;
      }
      const chunk = words.slice(i, i + 3).join("");
      i += 3;
      res.write(`data: ${JSON.stringify({ id, object: "chat.completion.chunk", choices: [{ index: 0, delta: { content: chunk }, finish_reason: null }] })}\n\n`);
    }, 25);
  });
});
server.listen(4100, () => console.log("mock model on 4100"));
