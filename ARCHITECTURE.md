# Architecture
Caller → Twilio number → POST /voice (TwiML `<Connect><ConversationRelay
language="id-ID" interruptible="any" dtmfDetection="true">`, optional
X-Twilio-Signature HMAC-SHA1 validation) → wss /relay → {setup|prompt|
interrupt|dtmf} JSON → WarungSession (deterministic Indonesian parser +
confirm-before-write ledger) → {type:"text",token,last:true} → Twilio TTS.
DTMF 0 = spoken recap. Ledger: append-only JSONL shared across calls
(ledger-store.mjs); production swap = one table keyed by caller number,
same entry shape. No LLM round-trip on the money path: reply computed
locally, so latency is STT/TTS only and every total is unit-testable.
Verified 29 Dec 2026 locally: 10/10 tests, /health, /voice TwiML, relay
prompt→confirm→recap and DTMF 0 over a real WebSocket. Live Twilio call
pending promo credit (Conversation Relay unavailable on trial accounts).
