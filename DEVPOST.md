# Devpost submission — WarungVoice (paste-ready; NOT submitted until Devpost URL/ID exists)
Track: 1 · The Voice AI Agent. Deadline 25 Jan 2027 17:00 PT = 26 Jan 2027 09:00 WITA.
Tagline: Call your warung ledger. Indonesian voice bookkeeping for micro-shops — confirm before anything is written.

## Inspiration
Millions of Indonesian warung (micro-shops) run on a paper notebook: sales and
customer credit (utang) written by hand, lost and disputed. Owners may not use
apps, but every one of them uses a phone.

## What it does
The owner calls one Twilio number and speaks Indonesian: "dua kopi satu nasi"
records a sale after read-back confirmation ("betul"); "tiga gorengan, catat
utang atas nama Budi" records credit by name; "bayar utang atas nama Budi"
settles it; "rekap" (or DTMF 0) speaks sales and outstanding credit aloud;
"hapus terakhir" undoes with confirmation; price/menu queries answer instantly.

## How we built it
Twilio Conversation Relay (id-ID speech, barge-in, DTMF) over a WebSocket to a
Node.js server. The ledger brain is deterministic, unit-tested code (10 tests):
Indonesian number words including compounds, aliases, confirm-before-write,
append-only JSONL persistence, optional Twilio signature validation.

## Challenges
Trust: a bookkeeping agent must never hallucinate money. So no LLM touches
totals, debt attribution or writes — speech is the interface, code is the
accountant. Even "tidak betul" (not correct) must cancel, never write; that
exact failure is regression-tested.

## Accomplishments / what we learned
A complete voice ledger loop — sale, credit, settle, recap, undo — provable
locally without credentials (demo + tests + relay simulation), ready to point
at a live Twilio number. Voice-first beats app-first for this audience.

## What's next
Live number for judges (pending promo credit), per-caller ledgers, daily
WhatsApp recap, and a pilot with real warung owners in Palangkaraya.

Built with: Twilio Conversation Relay, Node.js, WebSocket.
Repo: https://github.com/Syanin29/warungvoice (MIT)
Video: TBD public YouTube <3:00 (live call in first 10-15s)
Phone number for judges: TBD — keep live through judging (to 16 Feb 2027)
