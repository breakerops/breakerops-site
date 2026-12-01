# Slice 1: Matt files what you text, automatically

**Owner:** Claude (maker) · **Checker:** Oscar · **Approver:** Jake
**Target:** working on Jake's phone Wed Dec 2, 2026 · **Hard stop:** Fri Dec 4. If it isn't working by then, stop and rethink before building more.

## The problem
Today "Matt" in the app chat is a person-in-the-loop desk: a message emails the desk, and someone files it into the calendar or cabinet by hand. Most of the backend already exists and is live: the calendar (`calendar_items`, shown at /app), notes (`info_notes`), the cabinet (`cabinet_customers`, `cabinet_jobs`, `cabinet_quotes`, shown at /cabinet), the immutable source log (`inbound_messages`), and versioned parses (`message_parses`). What's missing is the translator: turning a chat message into the right records automatically and confirming what was saved.

## Done means
Jake texts Matt in the app. Within about 5 seconds:
1. The right records exist: dated things on the calendar, customers/jobs/quotes in the cabinet, facts as notes.
2. Matt replies in one short text stating what he saved, with the resolved date ("Got it. Call Dave about the panel quote, Thu Dec 3.").
3. Questions ("what's on tomorrow?", "what did I quote Miller?") get answered from the records, saying "as far as I know" when relevant.
4. Every record traces back to the message that created it.
5. The test set (`team/tests/owner-texts.json`) passes at least 22 of 25, with zero invented amounts, names or dates.

## How it works (one path, no new services)
In `chat-send`, after the owner's message is saved, for businesses on a one-line allowlist (Jake's only):
1. **Log the source.** Insert an `inbound_messages` row: `channel='chat'`, `provider='app'`, `provider_message_id=<messages.id>`, `from_phone='app'`. This is the immutable record everything traces to, and it means chat and SMS share one source log.
2. **Build context, kept small:** now in America/Chicago (the same timezone the reminder cron uses), open calendar items from 7 days ago onward, customers (id and name), open jobs (id, title, customer), open quotes, and the last 10 chat messages.
3. **One Claude Haiku call** (`REPLY_ANTHROPIC_KEY`, already set and capped at $5/month) with a single forced tool, `file_and_reply`, which returns the `reply` text plus a list of `actions`:
   `create_calendar_item` · `update_calendar_item` · `complete_calendar_item` · `create_customer` · `create_job` · `create_quote` · `update_quote` (state only: won, lost) · `create_note`.
   References to existing records use IDs from the context. Dates come back as `YYYY-MM-DD` with an optional `HH:MM`.
4. **Validate in code, not in the model.** IDs must exist in the context. Dates must parse. Any amount must appear in the message text. At most 5 actions. Anything that fails validation is dropped and logged. If an action was dropped, the reply must not claim it was saved, so the reply is regenerated from what actually got saved.
5. **Apply** with the service role. Record the full model output in `message_parses` (`parser_version='matt-llm-v1'`), set `source_ref` on cabinet rows, and set `external_key='msg:<inbound id>'` on calendar items.
6. **Reply.** Insert Matt's text into `messages` as `direction='out'`. The chat page already shows it live.

If anything fails, the owner's message is still saved, nothing half-applied is left behind, and Matt replies "Got your message. I couldn't file it just now." The failure goes in the function log.

**Remove for allowlisted businesses:** the desk email. A person no longer files these by hand.

## Matt's rules (in the prompt and enforced in code where possible)
Remember, organize and remind. No electrical, tax, legal or HR advice. Use only what was texted. Never invent a name, price, date or commitment. If one key detail is missing or ambiguous (which Dave? what day?), save what's certain and ask one short question. Plain words, no emojis, no dashes, under 320 characters.

## Not in this slice
SMS/Telnyx, outbound messages to customers, a push notification for Matt's reply, invoices, warranty, schedule proposals, long-term search beyond the context above, and other businesses. Each one is its own later slice.

## Before building (Oscar, 10 minutes)
Post the live column list for `calendar_items`, `info_notes`, `cabinet_customers`, `cabinet_jobs`, `cabinet_quotes`, `inbound_messages` and `message_parses` as a comment on this PR. The live database has drifted from the repo, so the code must match what's actually live. Also confirm that every one of those tables exists live.

## Ship path
Claude opens the code PR with the test results. Oscar checks it and runs the test set. Jake gives a go. Oscar deploys `chat-send` and runs a live check with one test message. Jake tries it on his phone.

## Retire after this works
The reply_cost lane, `reply-actual-production-v1`, the `haiku_build_*` tables and `matt_reply_enqueue`. That cleanup gets its own PR.
