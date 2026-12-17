# Slip: state of the build (2026-12-16, 05:52 GMT)

Buildathon: Burn the Chat / OpenUI. Entries close Dec 20 11:59 PM PT = Dec 21 07:59 GMT.
Track: Application. Judged on usefulness, interface fit, UX polish (1-5 each).

## Running it
`npm install && npm run dev` (Next 16, Turbopack, port 3000).
`.env` holds THESYS_API_KEY (OpenUI Gateway, free plan, minted 16 Dec for the account on the
business Gmail). With that key the app runs on `google/gemini-4-hydrogen-free`.
Any other OpenAI-compatible endpoint works through SLIP_BASE_URL / SLIP_API_KEY / SLIP_MODEL.
`scripts/mock-model.mjs` is a local stand-in on :4100 for UI work without the key.

## All five flows verified against the real model (16 Dec)
1. Board: "Who owes me this week?" -> read_books(outstanding) -> GH₵4,980 across 7 orders, sorted by
   days late, Remind per row, Reminded badge, Remind all + 14+ days.
2. Slip: "Show me ORD-1041" -> items, Total/Paid/Still owed, 21 days late badge, actions.
3. Record payment: tap Record payment -> form prefilled 840, MoMo/Cash/Bank, submit ->
   slip re-renders Paid 1,240 / Still owed 0 with a Settled badge.
4. Reminder: "Draft a reminder for ORD-1044" -> real WhatsApp text, Send on WhatsApp, Firmer, Mark reminded.
5. Month: "How did November go?" -> read_books(month: "November") -> November 2026, collected,
   still owed, average order, weekly bars, biggest debtor line.

## Fixed today, do not undo
- Gateway cloud mode wraps answers in `]]>openui:` markers and the model adds a prose preamble;
  either one leaves the renderer blank. src/app/api/chat/route.ts strips markers and anything
  before the program as the stream passes.
- Do not override `foreground` in the theme (it drives solid buttons and list surfaces).
- The library ThemeProvider must wrap AgentInterface or answers render in the default theme.

## Known issues / next
- Fixed 16 Dec: the month view was returning the global outstanding total as "still owed".
  It is now scoped to the month's own orders (November = GH₵840 from ORD-1041 alone).
  The board's GH₵4,980 is still correct: only one of the seven open orders is a November order.
- Fixed 16 Dec: chart bars are brand green through a CSS override on .openui-bar-chart-bar
  (the library hardcodes fill="#0285ff" as an attribute; the palette token is not used).
- No Celebration on a settled order even though the rule asks for it.
- Free-model latency is 9-13 s per answer. The demo video must cut around it, not fake it.
- Prompt quality is good but unpolished: watch for prose preambles, extra screens, wrong month.
- Then: one-minute demo video, public repo, submission post (all need his approval).

## Demo video v2 (recorded 17 Dec 00:26 GMT)
- /downloads/slip/slip-demo-v2.mp4, 33.0s, 1440x900, silent, burned captions.
- Seven beats: title, welcome, board (GH₵4,980 / 7 orders), reminder (ORD-1041), slip
  (1,240 / 400 / 840), payment form (840 prefilled), settled (paid 1,240, owed 0),
  month (collected 1,860, owed 0, average 947, W1-W5 bars, no legend), end card.
- Recorded against the real model. Latency is cut, never sped up.
- Two defects found and fixed by looking at frames, not at timings: the "Working" label
  clears between a tool call and the program, so the recorder now waits for the /api/chat
  stream to close; and the chart legend is .openui-default-legend-*, not .openui-chart-legend,
  so the old CSS rule never hid it.
- scripts/cut4.py locates each beat screenshot in the footage (2fps signature pass, stable
  for 4s, no index reused) instead of calibrating a clock, so a variable-frame-rate webm
  cannot shift the windows.

## Recording pipeline (dry-run verified 16 Dec 14:44)
- `scripts/record3.mjs` waits for the answer to finish (the shell prints "Working" while streaming),
  scrolls the newest answer to the top of `.openui-agent-thread-scroll-area` (the messages div does not
  scroll), screenshots, then holds 6s. It also injects `padding-bottom:72vh` on the scroll area for the
  duration of the recording only, so short answers can reach the top.
- `scripts/cut3.py <webm> <beatdir> <out.mp4>` calibrates the recorder clock against the video on the
  welcome beat, then cuts [shotAt+0.3, shotAt+5.3] per beat: entirely inside the finished screen.
- Verified against `scripts/mock-model.mjs` (a local stand-in, not used for the real video): six beats in
  ~80s, output 1440x900, 40.0s, no spinner, no strip of the previous screen, caption over its own screen.
- Real recording still waits on the Gateway quota reset at 00:00 GMT.

## BLOCKED 16 Dec 14:20: free-model quota exhausted
- The Gateway free plan's daily free-model requests ran out ("reset at 00:00 UTC"). Every answer now
  returns that error, so no clean recording is possible until 00:00 GMT 17 Dec.
- A one-shot wake is set for 00:05 GMT 17 Dec to re-record and re-cut.
- Do NOT use /downloads/slip/slip-demo.mp4 (the 41.4s file): captions sit over spinners on some beats.
- Fixed since that cut: newest answer scrolls to the top of the thread; chart legend removed;
  recorder holds 6s on each finished screen (scripts/record2.mjs). Cut windows must be [t+0.5, t+5.5]
  so a caption only ever sits over its own finished screen.

## Demo video (done 16 Dec 13:59)
- /downloads/slip/slip-demo.mp4: 41.4s, 1440x900, captions burned in, silent.
- Built from one continuous recording (scripts/record2.mjs) by matching each finished screen to a
  beat screenshot (/tmp/align.py), then cutting the waits and holding each screen 5s (/tmp/vid2/cut.py).
- Beats: title, welcome, board, reminder, slip, payment form, settled slip, month, end card.
- Re-record with a FRESH dev server: the book is in memory and keeps payments across sessions.

## Demo video (old notes)
- scripts/record.mjs records a real session (playwright video) and writes /tmp/vid/marks.json with
  the time of every beat. It got through welcome, board, remind, reminder, slip and the payment
  form on take 1 (timings in /tmp/record.log: board-done 32.3s, reminder-done 54.5s, slip-done 75.7s,
  payform-done 97.8s), then failed on the submit button selector.
- Next: match the submit button by /^Record GH/ or by role=button inside the form, re-record, then cut
  the waiting with ffmpeg (trim between marks, hold each finished screen ~3s), add captions, export 60s.
- The composer in a fresh context is the welcome composer: getByPlaceholder("Ask anything...").first().
  .openui-agent-thread-composer__input is hidden until a thread starts.

## Test harness
- scripts/shot.mjs <url> <out> <w> <h>; scripts/session.mjs (starter click), session2.mjs (one prompt),
  session3.mjs (slip -> payment -> settled), session4.mjs (reminder + month).
- scripts/signin.mjs: the OIDC sign-in + key mint (never prints the key).
- /preview renders the five golden programs statically.
