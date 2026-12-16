/**
 * Slip's tools. Each returns plain JSON the model can render directly.
 * All money is preformatted here so the model never does arithmetic.
 */
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  allOrders,
  balance,
  cedi,
  daysLate,
  getOrder,
  markReminded,
  monthReport,
  monthSummary,
  outstanding,
  paidOn,
  paymentsFor,
  recordPayment,
  reminderText,
} from "../shop/store";

const json = (v: unknown) => JSON.stringify(v);

export const readBooks = tool(
  async ({ view, order_id, customer, days, month }) => {
    if (view === "order") {
      const o = getOrder(order_id ?? "");
      if (!o) return json({ error: `No order ${order_id}. Use lookup to find it.` });
      return json({
        order: o.id,
        customer: o.customer,
        date: o.createdAt,
        days_late: daysLate(o),
        items: o.items.map((i) => `${i.qty} × ${i.name}`),
        total: cedi(o.total),
        paid: cedi(paidOn(o.id)),
        owed: cedi(balance(o)),
        settled: balance(o) === 0,
        reminded_on: o.remindedAt,
        payments: paymentsFor(o.id).map((p) => `${cedi(p.amount)} ${p.method} ${p.reference} on ${p.at}`),
      });
    }
    if (view === "month") {
      if (month) {
        const named = monthReport(month);
        if (!named) return json({ error: `No month called ${month}.` });
        return json(named);
      }
      return json(monthSummary(days ?? 30));
    }
    if (view === "customer") {
      const name = (customer ?? "").toLowerCase();
      const mine = allOrders().filter((o) => o.customer.toLowerCase().includes(name));
      if (!mine.length) return json({ error: `No customer matching ${customer}.` });
      return json({
        customer: mine[0].customer,
        phone: mine[0].phone,
        orders: mine.map((o) => ({
          order: o.id,
          date: o.createdAt,
          total: cedi(o.total),
          paid: cedi(paidOn(o.id)),
          owed: cedi(balance(o)),
          days_late: daysLate(o),
        })),
      });
    }
    const open = outstanding();
    const total = open.reduce((s, r) => s + r.owed, 0);
    const rows = (days ? open.filter((r) => r.days >= days) : open).map((r) => ({
      order: r.order.id,
      customer: r.order.customer,
      owed: cedi(r.owed),
      days_late: r.days,
      reminded_on: r.order.remindedAt,
    }));
    return json({
      outstanding_total: cedi(total),
      open_orders: open.length,
      over_a_week: open.filter((r) => r.days >= 7).length,
      shown: rows.length,
      rows,
    });
  },
  {
    name: "read_books",
    description:
      "Read the shop's books. view=outstanding lists every unpaid order with what is owed and how late it is; view=order returns one order with its items, payments and balance; view=month returns collected, billed, average order and weekly totals; view=customer returns one customer's orders.",
    schema: z.object({
      view: z.enum(["outstanding", "order", "month", "customer"]),
      order_id: z.string().optional().describe("Order id, e.g. ORD-1041. Required for view=order."),
      customer: z.string().optional().describe("Customer name, for view=customer."),
      month: z
        .string()
        .optional()
        .describe("For view=month, a named month like November, or 2026-11. Omit for the last 30 days."),
      days: z
        .number()
        .optional()
        .describe("For view=outstanding, only orders at least this many days late. For view=month, the window in days."),
    }),
  },
);

export const lookup = tool(
  async ({ query }) => {
    const q = query.toLowerCase().trim();
    const hits = allOrders()
      .filter((o) => o.customer.toLowerCase().includes(q) || o.id.toLowerCase().includes(q))
      .map((o) => ({
        order: o.id,
        customer: o.customer,
        owed: cedi(balance(o)),
        days_late: daysLate(o),
      }));
    return json(hits.length ? { matches: hits } : { matches: [], note: "Nothing matched. Ask which order." });
  },
  {
    name: "lookup",
    description: "Find orders by customer name or order id when the user does not give an exact order id.",
    schema: z.object({ query: z.string().describe("Customer name or order id, as the user said it.") }),
  },
);

export const record = tool(
  async ({ order_id, amount, method, reference }) => {
    const res = recordPayment({ orderId: order_id, amount, method, reference });
    const o = getOrder(order_id);
    return json({
      ok: res.ok,
      message: res.message,
      order: o?.id,
      owed_now: o ? cedi(balance(o)) : null,
      settled: o ? balance(o) === 0 : null,
    });
  },
  {
    name: "record_payment",
    description:
      "Record money received against an order. amount is in cedis as a number. Never record more than the balance.",
    schema: z.object({
      order_id: z.string().describe("Order id, e.g. ORD-1041."),
      amount: z.number().describe("Amount received, in cedis."),
      method: z.enum(["MoMo", "Cash", "Bank"]),
      reference: z.string().optional().describe("Mobile money or bank reference, when the user gives one."),
    }),
  },
);

export const draftReminder = tool(
  async ({ order_id, tone }) => {
    const o = getOrder(order_id);
    if (!o) return json({ error: `No order ${order_id}.` });
    const text = reminderText(order_id, tone ?? "warm");
    return json({
      order: o.id,
      customer: o.customer,
      phone: o.phone,
      tone: tone ?? "warm",
      text,
      whatsapp: `https://wa.me/${o.phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(text)}`,
    });
  },
  {
    name: "draft_reminder",
    description:
      "Draft a payment reminder message for one order. Returns the text and a wa.me link. tone=warm for a friendly nudge, firm when the order is well overdue.",
    schema: z.object({
      order_id: z.string(),
      tone: z.enum(["warm", "firm"]).optional(),
    }),
  },
);

export const markRemindedTool = tool(
  async ({ order_id }) => {
    const ok = markReminded(order_id);
    return json({ ok, order: order_id });
  },
  {
    name: "mark_reminded",
    description: "Mark that the owner sent the reminder for this order, so the board can show it.",
    schema: z.object({ order_id: z.string() }),
  },
);

export const shopTools = [readBooks, lookup, record, draftReminder, markRemindedTool];
