/**
 * Slip's book. A single shop's orders and payments, held in memory and
 * reseeded on boot, so the demo always starts from the same Monday morning.
 * Everything the model needs is computed here: totals, balances, days late.
 * The model picks the screen; it never does the arithmetic.
 */

export type Item = { name: string; qty: number; price: number };
export type Order = {
  id: string;
  customer: string;
  phone: string;
  items: Item[];
  createdAt: string; // ISO date
  total: number;
  remindedAt: string | null;
};
export type Payment = {
  id: string;
  orderId: string;
  amount: number;
  method: "MoMo" | "Cash" | "Bank";
  reference: string;
  at: string; // ISO date
};

const DAY = 86_400_000;
const today = () => new Date();

function daysAgo(n: number): string {
  const d = new Date(today().getTime() - n * DAY);
  return d.toISOString().slice(0, 10);
}

function order(
  id: string,
  customer: string,
  phone: string,
  days: number,
  items: Item[],
  remindedAt: string | null = null,
): Order {
  const total = items.reduce((sum, i) => sum + i.qty * i.price, 0);
  return { id, customer, phone, items, createdAt: daysAgo(days), total, remindedAt };
}

const ORDERS: Order[] = [
  order("ORD-1041", "Ama Mensah", "+233 24 551 0182", 21, [
    { name: "Kente scarf", qty: 2, price: 450 },
    { name: "Beaded bag", qty: 1, price: 340 },
  ]),
  order("ORD-1044", "Kojo Boateng", "+233 20 447 9930", 12, [
    { name: "Ankara, 6 yards", qty: 4, price: 180 },
    { name: "Adinkra cushion cover", qty: 1, price: 90 },
  ]),
  order("ORD-1046", "Akosua Frimpong", "+233 27 110 4477", 9, [
    { name: "Batakari smock", qty: 1, price: 520 },
  ], daysAgo(2)),
  order("ORD-1049", "Efua Owusu", "+233 55 903 2214", 6, [
    { name: "Kente stole", qty: 2, price: 260 },
  ]),
  order("ORD-1051", "Kwame Asare", "+233 24 880 3311", 4, [
    { name: "Beads set", qty: 3, price: 120 },
    { name: "Ankara, 6 yards", qty: 1, price: 180 },
  ]),
  order("ORD-1052", "Yaa Asantewaa", "+233 50 226 7788", 2, [
    { name: "Kente scarf", qty: 3, price: 450 },
    { name: "Beaded bag", qty: 1, price: 340 },
  ]),
  order("ORD-1053", "Nana Yaw Darko", "+233 26 774 5502", 1, [
    { name: "Adinkra cushion cover", qty: 4, price: 90 },
  ]),
  order("ORD-1038", "Abena Serwaa", "+233 24 118 6640", 34, [
    { name: "Ankara, 6 yards", qty: 6, price: 180 },
  ]),
  order("ORD-1035", "Ama Mensah", "+233 24 551 0182", 45, [
    { name: "Batakari smock", qty: 1, price: 520 },
  ]),
  order("ORD-1031", "Kwame Asare", "+233 24 880 3311", 58, [
    { name: "Kente stole", qty: 1, price: 260 },
  ]),
];

const PAYMENTS: Payment[] = [
  { id: "PM-2201", orderId: "ORD-1038", amount: 1080, method: "MoMo", reference: "MP-8841", at: daysAgo(20) },
  { id: "PM-2204", orderId: "ORD-1035", amount: 520, method: "MoMo", reference: "MP-9014", at: daysAgo(31) },
  { id: "PM-2207", orderId: "ORD-1031", amount: 260, method: "Cash", reference: "-", at: daysAgo(44) },
  { id: "PM-2212", orderId: "ORD-1041", amount: 400, method: "MoMo", reference: "MP-9322", at: daysAgo(14) },
  { id: "PM-2215", orderId: "ORD-1044", amount: 300, method: "Cash", reference: "-", at: daysAgo(6) },
];

export const cedi = (n: number) =>
  "GH₵" + n.toLocaleString("en-GH", { maximumFractionDigits: 0 });

export function daysLate(o: Order): number {
  return Math.max(0, Math.round((today().getTime() - new Date(o.createdAt).getTime()) / DAY));
}

export function paidOn(orderId: string): number {
  return PAYMENTS.filter((p) => p.orderId === orderId).reduce((s, p) => s + p.amount, 0);
}

export function balance(o: Order): number {
  return Math.max(0, o.total - paidOn(o.id));
}

export function allOrders(): Order[] {
  return [...ORDERS];
}

export function getOrder(id: string): Order | undefined {
  return ORDERS.find((o) => o.id.toLowerCase() === id.toLowerCase());
}

export function paymentsFor(orderId: string): Payment[] {
  return PAYMENTS.filter((p) => p.orderId === orderId);
}

export function outstanding() {
  const open = ORDERS.filter((o) => balance(o) > 0).map((o) => ({
    order: o,
    owed: balance(o),
    days: daysLate(o),
  }));
  open.sort((a, b) => b.days - a.days);
  return open;
}

export function recordPayment(input: {
  orderId: string;
  amount: number;
  method: Payment["method"];
  reference?: string;
}): { ok: boolean; message: string; payment?: Payment } {
  const o = getOrder(input.orderId);
  if (!o) return { ok: false, message: `No order ${input.orderId}.` };
  if (!(input.amount > 0)) return { ok: false, message: "Amount must be more than zero." };
  if (input.amount > balance(o))
    return {
      ok: false,
      message: `${o.id} only has ${cedi(balance(o))} left. Record ${cedi(balance(o))} or less.`,
    };
  const payment: Payment = {
    id: "PM-" + (2216 + PAYMENTS.length),
    orderId: o.id,
    amount: input.amount,
    method: input.method,
    reference: input.reference?.trim() || (input.method === "MoMo" ? "MP-" + Math.floor(9000 + Math.random() * 900) : "-"),
    at: new Date().toISOString().slice(0, 10),
  };
  PAYMENTS.push(payment);
  return { ok: true, message: `Recorded ${cedi(input.amount)} on ${o.id}.`, payment };
}

export function markReminded(orderId: string): boolean {
  const o = getOrder(orderId);
  if (!o) return false;
  o.remindedAt = new Date().toISOString().slice(0, 10);
  return true;
}

export function monthSummary(days = 30) {
  const since = today().getTime() - days * DAY;
  const inWindow = PAYMENTS.filter((p) => new Date(p.at).getTime() >= since);
  const collected = inWindow.reduce((s, p) => s + p.amount, 0);
  const ordersInWindow = ORDERS.filter((o) => new Date(o.createdAt).getTime() >= since);
  const billed = ordersInWindow.reduce((s, o) => s + o.total, 0);
  const owed = outstanding().reduce((s, r) => s + r.owed, 0);
  const weeks: { week: string; collected: number }[] = [];
  for (let w = 3; w >= 0; w--) {
    const end = today().getTime() - w * 7 * DAY;
    const start = end - 7 * DAY;
    const sum = PAYMENTS.filter((p) => {
      const t = new Date(p.at).getTime();
      return t > start && t <= end;
    }).reduce((s, p) => s + p.amount, 0);
    weeks.push({ week: w === 0 ? "This week" : `${w + 1} weeks ago`.replace("1 weeks", "Last week"), collected: sum });
  }
  const byCustomer = new Map<string, number>();
  for (const o of ordersInWindow) {
    const owedHere = balance(o);
    if (owedHere > 0) byCustomer.set(o.customer, (byCustomer.get(o.customer) ?? 0) + owedHere);
  }
  const topDebtors = [...byCustomer.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([customer, owed]) => ({ customer, owed: cedi(owed) }));
  return {
    window: `the last ${days} days`,
    collected: cedi(collected),
    collectedRaw: collected,
    billed: cedi(billed),
    stillOwed: cedi(owed),
    orderCount: ordersInWindow.length,
    averageOrder: cedi(ordersInWindow.length ? Math.round(billed / ordersInWindow.length) : 0),
    weeks,
    topDebtors,
  };
}

export function reminderText(orderId: string, tone: "warm" | "firm" = "warm"): string {
  const o = getOrder(orderId);
  if (!o) return "";
  const owed = cedi(balance(o));
  const days = daysLate(o);
  if (tone === "firm") {
    return `Good afternoon ${o.customer.split(" ")[0]}, this is about ${o.id}. ${owed} is still open and it is now ${days} days. Please send it by MoMo to the same number today so I can close the book. Thank you.`;
  }
  return `Good afternoon ${o.customer.split(" ")[0]}! It's ${o.id} from Nhyira Textiles, ${owed} still open. No rush if you're sorting it this week, but if you can send it by MoMo today I'll mark it off. Thank you!`;
}

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/** A named month, the most recent one that has passed, or the current one. */
function resolveMonth(name: string): { year: number; month: number; label: string } | null {
  const raw = name.trim().toLowerCase();
  const iso = raw.match(/^(\d{4})-(\d{2})$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]) - 1;
    return { year, month, label: `${MONTHS[month][0].toUpperCase()}${MONTHS[month].slice(1)} ${year}` };
  }
  const index = MONTHS.findIndex((m) => m === raw || m.startsWith(raw.slice(0, 3)));
  if (index < 0) return null;
  const now = new Date();
  let year = now.getFullYear();
  if (index > now.getMonth()) year -= 1;
  const label = `${MONTHS[index][0].toUpperCase()}${MONTHS[index].slice(1)} ${year}`;
  return { year, month: index, label };
}

export function monthReport(name: string) {
  const target = resolveMonth(name);
  if (!target) return null;
  const inMonth = (iso: string) => {
    const d = new Date(iso);
    return d.getFullYear() === target.year && d.getMonth() === target.month;
  };
  const collectedIn = PAYMENTS.filter((p) => inMonth(p.at));
  const collected = collectedIn.reduce((s, p) => s + p.amount, 0);
  const ordersIn = ORDERS.filter((o) => inMonth(o.createdAt));
  const billed = ordersIn.reduce((s, o) => s + o.total, 0);
  const daysInMonth = new Date(target.year, target.month + 1, 0).getDate();
  const weeks: { week: string; collected: number }[] = [];
  for (let w = 0; w < 5; w++) {
    const start = new Date(target.year, target.month, 1 + w * 7);
    if (start.getMonth() !== target.month) break;
    const end = new Date(target.year, target.month, 1 + (w + 1) * 7);
    const sum = collectedIn
      .filter((p) => {
        const d = new Date(p.at);
        return d >= start && d < end;
      })
      .reduce((s, p) => s + p.amount, 0);
    weeks.push({ week: `W${w + 1}`, collected: sum });
  }
  const byCustomer = new Map<string, number>();
  for (const o of ORDERS) {
    const owed = balance(o);
    if (owed > 0) byCustomer.set(o.customer, (byCustomer.get(o.customer) ?? 0) + owed);
  }
  const topDebtors = [...byCustomer.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([customer, owed]) => ({ customer, owed: cedi(owed) }));
  // Still owed is scoped to this month's orders, not the whole book.
  const stillOwedHere = ordersIn.reduce((s, o) => s + balance(o), 0);
  return {
    month: target.label,
    days_in_month: daysInMonth,
    collected: cedi(collected),
    collected_raw: collected,
    billed: cedi(billed),
    order_count: ordersIn.length,
    average_order: cedi(ordersIn.length ? Math.round(billed / ordersIn.length) : 0),
    still_owed: cedi(stillOwedHere),
    orders: ordersIn.map((o) => ({
      order: o.id,
      customer: o.customer,
      date: o.createdAt,
      total: cedi(o.total),
      paid: cedi(paidOn(o.id)),
      owed: cedi(balance(o)),
    })),
    weeks,
    top_debtors: topDebtors,
  };
}
