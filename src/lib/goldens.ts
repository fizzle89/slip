export type Golden = { id: string; label: string; lang: string };

export const GOLDENS: Golden[] = [
  {
    id: "board",
    label: "Money board",
    lang: `root = Col([top, board, foot], 18)
top = Card([Row([Col([Caption("Outstanding"), Title("GH₵4,280", "3xl")], 2), Badge("7 orders", "warning")], null, "end", "between")], "soft", 10)
board = Table(["Customer", "Order", "Owed", "Late", ""], rows)
rows = [r1, r2, r3, r4]
r1 = ["Ama Mensah", "ORD-1041", "GH₵1,240", "21 days", a1]
r2 = ["Kojo Boateng", "ORD-1044", "GH₵860", "12 days", a2]
r3 = ["Efua Owusu", "ORD-1049", "GH₵540", "6 days", a3]
r4 = ["Yaa Asantewaa", "ORD-1052", "GH₵1,640", "2 days", a4]
a1 = Button("Remind", @ToAssistant("Write a reminder to Ama Mensah for ORD-1041"), "soft", null, "sm")
a2 = Button("Remind", @ToAssistant("Write a reminder to Kojo Boateng for ORD-1044"), "soft", null, "sm")
a3 = Button("Remind", @ToAssistant("Write a reminder to Efua Owusu for ORD-1049"), "soft", null, "sm")
a4 = Button("Remind", @ToAssistant("Write a reminder to Yaa Asantewaa for ORD-1052"), "soft", null, "sm")
foot = Row([Button("Remind all 7", @ToAssistant("Write reminders for every overdue order"), "solid"), Button("14+ days only", @ToAssistant("Show only orders more than 14 days late"), "ghost")], 10)`,
  },
  {
    id: "slip",
    label: "Order slip",
    lang: `root = Col([head, items, money, actions], 16)
head = Row([Col([Title("ORD-1041", "lg"), Caption("Ama Mensah · 12 Nov")], 3), Badge("21 days late", "danger")], null, "start", "between")
items = Card([List([ListItem("2 × Kente scarf", "GH₵900"), ListItem("1 × Beaded bag", "GH₵340")], "none")], "outline", 6)
money = Card([Col([Row([Text("Total", "sm"), Text("GH₵1,240", "sm", null, "medium")], null, "start", "between"), Row([Text("Paid", "sm"), Text("GH₵0", "sm", null, "medium")], null, "start", "between"), Divider(), Row([Text("Still owed", "md", null, "semibold"), Text("GH₵1,240", "md", null, "semibold")], null, "start", "between")], 10)], "soft", 12)
actions = Row([Button("Record payment", @ToAssistant("Record a payment on ORD-1041"), "solid"), Button("Send reminder", @ToAssistant("Write a reminder to Ama Mensah for ORD-1041"), "outline")], 10)`,
  },
  {
    id: "pay",
    label: "Record payment",
    lang: `root = Col([head, form])
head = Col([Title("Record payment", "lg"), Caption("ORD-1041 · GH₵840 still owed")], 2)
$amount = 840
$method = "MoMo"
$ref = ""
form = Form([amount, method, ref, submit])
amount = Input($amount, "Amount received", "number")
method = SegmentedControl($method, ["MoMo", "Cash", "Bank"])
ref = Input($ref, "Mobile money reference", "text")
submit = Button("Record GH₵840", @ToAssistant("Record " + $amount + " " + $method + " on ORD-1041"), "solid", null, "lg", null, false, true)`,
  },
  {
    id: "remind",
    label: "Reminder",
    lang: `root = Col([head, msg, actions])
head = Row([Col([Title("Reminder", "lg"), Caption("Ama Mensah · ORD-1041 · GH₵840")], 2), Badge("21 days late", "danger")], 3, "start", "between")
msg = Quote("Good afternoon Ama! It's ORD-1041 from Nhyira Textiles, GH₵840 still open. No rush if you're sorting it this week, but if you can send it by MoMo today I'll mark it off. Thank you!")
actions = Row([Button("Send on WhatsApp", @OpenUrl("https://wa.me/233245510182"), "solid"), Button("Firmer", @ToAssistant("Draft a firmer reminder for ORD-1041"), "outline"), Button("Mark reminded", @ToAssistant("Mark ORD-1041 reminded"), "ghost")], 3, null, "start", true)`,
  },
  {
    id: "month",
    label: "Month",
    lang: `root = Col([head, kpis, chart, note], 16)
head = Col([Title("November", "lg"), Caption("1–30 Nov · 41 orders")], 2)
kpis = Row([k1, k2, k3], 10)
k1 = Card([Col([Caption("Collected"), Title("GH₵12,940", "xl")], 2)], "soft", 10)
k2 = Card([Col([Caption("Still owed"), Title("GH₵4,280", "xl")], 2)], "soft", 10)
k3 = Card([Col([Caption("Average order"), Title("GH₵421", "xl")], 2)], "soft", 10)
chart = Chart("bar", data, "week", ["collected"])
data = [{week: "W1", collected: 2100}, {week: "W2", collected: 3400}, {week: "W3", collected: 2600}, {week: "W4", collected: 4840}]
note = Text("Best week was the last one, mostly Ama Mensah's two big orders.")`,
  },
];
