# Slip

Demo: link added once the video is up.

A money desk for a one-person shop. Ask the books a question and the answer is the screen that does
the job, not a paragraph: a board of who owes you, one order's slip, a payment form, a reminder you
can send, or the month.

Built for the OpenUI "Burn the Chat" buildathon. The model answers in OpenUI Lang, the OpenUI
renderer draws it while it streams, and the shop's own tools supply every number.

## What it does

- **Money board.** "Who owes me this week?" lists every open order with what is owed and how late it
  is, sorted worst first, with a Remind button on each row.
- **Order slip.** "Show me ORD-1041" gives the items, the total, what has been paid and what is left.
- **Record payment.** A form prefilled with the balance, MoMo, cash or bank. Submitting writes to the
  books and the slip comes back settled.
- **Reminder.** Drafts the message for that customer, with a WhatsApp link, a firmer tone and a
  mark-reminded action.
- **Month.** "How did November go?" gives collected, still owed, average order, weekly bars and the
  biggest debtor, all scoped to that month.

## Run it

```bash
npm install
cp .env.example .env     # then set THESYS_API_KEY (or SLIP_API_KEY + SLIP_BASE_URL)
npm run dev
```

Open http://localhost:3000 and ask it something. Without a key the app still boots and shows its
first screen; asking a question returns a 503 that says which variable to set.

### The model

The app needs one OpenAI-compatible model endpoint. Two ways:

1. **OpenUI Gateway** (what the buildathon uses). Put a Gateway key in `.env` as `THESYS_API_KEY`.
   The free plan covers it: `npx @openuidev/cli@latest generate-api-key`.
2. **Any other provider.** Set `SLIP_BASE_URL`, `SLIP_API_KEY` and `SLIP_MODEL` in `.env`.

Without a key the UI still runs; answers fail at the model call.

## How it is put together

| Piece | Where |
| --- | --- |
| The shop's book: orders, payments, balances, reminders | `src/lib/shop/store.ts` |
| The tools the model must call before it answers | `src/lib/tools/shop.ts` |
| The rules and few-shot screens the model learns | `src/lib/library.ts` |
| The agent and its model wiring | `src/agent.ts` |
| The chat shell, brand and starters | `src/components/slip-chat.tsx`, `src/lib/theme.ts` |

Money is computed on the server and handed to the model preformatted, so the model never does
arithmetic and never invents an amount. Every screen is generated: nothing in `src/` holds a
hardcoded answer program.

`npm run generate` rebuilds the component spec from `src/lib/library.ts` after you change the rules.
`/preview` renders the reference screens statically, which is handy when changing the prompt.

## Notes

- The book is in memory and reseeds on boot, so a restart resets the demo.
- `scripts/` holds the one-off harnesses used to build the app and record the demo: a local stand-in
  model (`mock-model.mjs`), Playwright recorders and screenshot helpers, and the ffmpeg cut scripts.
  None of it is part of the app.
