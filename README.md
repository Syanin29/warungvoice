# WarungVoice — a phone-call ledger for Indonesian warung owners
**Twilio Voice AI Hackathon · Track 1: The Voice AI Agent · solo, Palangkaraya, Indonesia · MIT**

Millions of Indonesian *warung* (micro-shops) still run on a paper notebook:
sales and customer credit (*utang/bon*) written by hand, lost, disputed.
WarungVoice turns any phone call into the ledger. The owner calls one number
and says, in Indonesian: *"dua kopi satu nasi"* (two coffees, one rice) — the
agent reads back the items and total, waits for *"betul"* (correct), and only
then writes the entry. *"Tiga gorengan, catat utang atas nama Budi"* records
credit by name; *"bayar utang atas nama Budi"* settles it; *"rekap"* speaks
today's sales and outstanding credit aloud. No app, no smartphone literacy,
no typing — voice is the interface these owners already use.

## Why it fits the rubric
- **Technical:** Twilio **Conversation Relay** (id-ID STT/TTS, barge-in
  `interruptible="any"`, DTMF `0` = spoken recap) over a WebSocket, TwiML
  webhook with optional `X-Twilio-Signature` validation, append-only JSONL
  ledger shared across calls. Verified locally end-to-end (TwiML, health,
  relay prompts, DTMF) — see tests.
- **Trust by design:** money math is deterministic code, **never an LLM
  guess**. Nothing is written until the caller confirms; "tidak/batal"
  writes nothing — even "tidak betul" (regression-tested). 10 unit tests.
- **Design:** Indonesian number words incl. compounds (*dua puluh lima* =
  25), aliases (indomie→mie), read-back confirmation, undo, debt settle,
  price/menu queries, graceful re-ask instead of a hallucinated sale.
- **Impact:** a named, underserved group with a daily, money-losing problem.
- **Innovation:** not a support bot — a voice-first bookkeeping system of record.

## Architecture
```mermaid
flowchart LR
  A[Warung owner phone] -->|calls| B[Twilio number]
  B -->|POST /voice| C[TwiML Connect ConversationRelay id-ID]
  C <-->|wss /relay prompt/dtmf/text| D[WarungSession deterministic parser]
  D --> E[(append-only ledger.jsonl)]
  D -->|read-back, confirm before write| C
```
Detail: [ARCHITECTURE.md](ARCHITECTURE.md) · Demo script: [DEMO-SCRIPT.md](DEMO-SCRIPT.md)

## Run it (no credentials needed for demo/tests)
```bash
node demo.mjs         # scripted call transcript
node --test test.mjs  # 10 tests
npm i && PUBLIC_WSS_URL=wss://your-host/relay PUBLIC_URL=https://your-host npm start
# Point a Twilio number's Voice webhook at POST https://your-host/voice
```
Honest status: prototype verified locally; live Twilio number pending the
hackathon promo credit (Conversation Relay is unavailable on trial accounts).
