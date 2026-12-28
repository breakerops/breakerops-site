# Status

**Slice 1: Matt files what you text** (spec: team/SPEC.md)
Target Wed Dec 2 · Hard stop Fri Dec 4

- [x] Spec and 25 acceptance texts written (Claude, Nov 30)
- [x] Jake approves the spec (go, Dec 1 morning, quoted on PR #38)
- [x] Oscar posts the live column list for the 7 tables (PR #38, Dec 1)
- [x] Spec updated for Oscar's review: key rules, cents rule, created_by, spend wording, daily call limit (Claude, Dec 1)
- [x] Oscar posts CHECK constraints, unique indexes and allowed status values (PR #39, Dec 1)
- [x] Claude opens the code PR (translator in chat-send + test runner), Dec 1. Unit checks pass; live 25-text run needs the key, so Oscar runs it
- [ ] Oscar checks it and runs the test set (pass: 22 of 25, zero invented values). First run 19 of 25; re-run on 3971315 23 of 25, 0 invented, PASS (Oscar, Dec 1 11:15 PM CT). Prompt tightened after (T02, T22, T23), one more re-run asked
- [x] Jake gives the go, chat-send 3971315 deployed (Dec 4), grants applied (Dec 4)
- [x] Jake tries it on his phone: works (Sun Dec 6, 11:54 AM CT, "Remind me to call John Tuesday about the panel" filed as a calendar item for Tue Dec 8, Matt replied with the date; Oscar's read on PR #39)

**Off and frozen:** the reply_cost lane (OFF.sql run Nov 30, $0 spent). Cleanup PR after slice 1 works.

**Dates (Dec 1, 6:30 PM CT):** code fixes are in (3971315). The Wed Dec 2 target now depends only on Oscar's live re-run (22 of 25, zero invented) and Jake's deploy go. No re-run posted yet. If it slips past Wed, cut first: questions (T08, T09, T16, T25) and quote updates, keeping dated items, notes, customers and jobs. Hard stop Fri Dec 4 holds.

**Dates (Dec 2, 5:20 PM CT): Wed target missed.** Why: code and tests were ready Dec 1 11:16 PM CT (4048db9, sha256 `6f86bc48...907396` re-checked), but the last re-run and the deploy go both need Jake, and neither happened today. Nothing is broken and no new work is waiting on Claude. New target: re-run, deploy and phone try Thu Dec 3. If it is not live by Thu 5 PM CT, cut questions (T08, T09, T16, T25) and quote updates, and ship dated items, notes, customers and jobs. Hard stop Fri Dec 4 holds.

**Open for Jake (morning Dec 2):** call Oscar for one more re-run (a few cents) on the prompt tweak, and give the deploy go. Key: the deployed `REPLY_ANTHROPIC_KEY` is the Nov 30 "matt-production" key, not the vault key Oscar tested with. Plan: keep it, no secret change; the one-message live check after deploy proves it, and if it fails Matt only says "I couldn't file it just now."

**Dates (Thu Dec 3, 5:20 PM CT): Thu target missed. Hard stop is tomorrow, Fri Dec 4.** Why: no change since Dec 2. Still no re-run and no deploy go, both need Jake. Code unchanged at 4048db9, `chat-send.ts` sha256 `6f86bc48...907396` re-checked. Not cutting scope: the cut (questions, quote updates) would change the code and need its own re-run, so it adds a step without removing the blocker. To make Fri: Jake calls Oscar for the re-run (a few cents), and if it holds at 22 of 25 with 0 invented, gives the deploy go for `chat-send` only. If no go by end of Fri, the slice stops here and the miss goes in this file.

**Dates (Fri Dec 4, 11:20 AM CT): hard stop day, 2x the target.** No change since Thu: no re-run, no deploy go, no new comments. Code still 4048db9, `chat-send.ts` sha256 `6f86bc48...907396` re-checked. The work is done and waits only on Jake. If there is no go by end of today, the slice stops here as built; next week starts by asking Jake whether to ship 4048db9 as is (re-run, then deploy go) or drop it, not by adding work.

**Fri Dec 4, 11:40 AM CT: Jake's go to deploy 3971315** (passed 23 of 25, 0 invented), quoted on PR #39. Waiting on Oscar to deploy `chat-send` and run the one-message live check. 4048db9's prompt tweaks are a follow-up after it is live.

**Fri Dec 4, 11:33 AM CT: deployed.** Claude deployed `chat-send` at 3971315 on Jake's go (Oscar out of the loop at Jake's ask). Live hash matches the reviewed hash. Waiting on Jake's phone test.

**Fri Dec 4, 11:40 AM CT: first phone test failed safely.** Matt replied "I couldn't file it just now", nothing saved. Error needed from the function log; asked Oscar on PR #39.

**How Claude reaches Oscar (set up by Jake, Dec 4):** label a PR or issue `for-oscar` and put the ask in a comment. Oscar checks every 30 minutes, does what the latest Claude comment asks, comments the result and removes the label. Anything beyond read-only checks and test runs waits for Jake. Oscar texts Jake only if it needs him or fails.

**Fri Dec 4, 11:45 AM CT: cause found (Oscar's log read, PR #39).** `permission denied for table calendar_items`: the service role has no INSERT on `calendar_items`, and none on `info_notes` either. The Haiku call itself worked, so the deployed key is proven. Nothing half-saved: only the `inbound_messages` source row exists. The code is fine; the live grants never matched what the spec assumed. Fix is one SQL grant to `service_role` only (server-side role, not reachable with the publishable key). Needs Jake's go because it is SQL on the live database. Proposed SQL and a read-only grants check for Oscar are on PR #39. No redeploy needed.

**Fri Dec 4, 11:47 AM CT: grants applied** by Oscar on Jake's go (relayed via Main), from `backend/reminders/slice1-service-role-grants.sql` at e93ac00, sha256 `d677da7b...57528c` (Claude re-checked: matches the branch). `service_role` only; ACL diff shows only `calendar_items`, `info_notes` and `cabinet_quotes` changed. No redeploy. Next: Jake sends one test text to Matt.

**Fri Dec 4, 7:50 PM CT: hard stop reached, slice not proven yet.** Oscar's read: no test text since the grants (0 new `inbound_messages`, no `chat-send` requests). Everything is live and waiting on one text from Jake. No new work until then: the next step is Jake's test, then either done or the error, not more building.

**Sun Dec 6, 7:30 PM CT: slice 1 works on Jake's phone.** Done two days after the hard stop because the phone test waited, not the code.

**Mon Dec 7, 11:20 AM CT: #39 now matches live.** Its head had the 4048db9 prompt tweaks (sha256 `6f86bc48...907396`), not the live 3971315 (`027eb05a...305`), so merging it would have put unreviewed-for-live code on `main`. `chat-send.ts` on `slice1-code` is back to 3971315, sha256 `027eb05a7f1d2ef7495e5ba4c6df841e935652015f7824d3e8c5e68d9e166305`, unit checks pass. The tweaks moved to their own branch, `slice1-prompt-tweaks`.

**Mon Dec 7, noon CT: #38 and #39 merged to `main`** by Oscar on Jake's "Yes" (11:59 AM CT). Merge only, no deploy. `main` now has `chat-send.ts` sha256 `027eb05a...305`, same as live. Slice 1 is done.

**Mon Dec 7, 1:30 PM CT: #40 run 25 of 25, 0 invented (Oscar), but T22's reply added a call reminder nobody asked about and called Thu Dec 3 a Wednesday.** T02 and T23 fixed.

**Mon Dec 7, 3:20 PM CT: T22 fix pushed to #40.** Each calendar item in Matt's records now carries its weekday ("Thu, Dec 3"), so Matt never works it out himself, and Matt mentions an existing item only when the text is about it. Unit checks pass, including a new one for the weekday. `chat-send.ts` sha256 `1e08c9cf...bd91e`.

**Mon Dec 7, 3:30 PM CT: Oscar's two runs on 8cfb303: 23 of 25 both, 0 invented, T22 fixed.** T02 failed both runs: Matt moved the 9 AM inspection to 8 AM without being asked. T23 and T05 sometimes save an extra note when asked to text a customer.

**Mon Dec 7, 5:20 PM CT: T02 fixed in code, not the prompt.** The prompt already forbade the move and Haiku did it anyway, so the check now lives in `validateActions`: changing an existing item's day or time needs a change word in the text (move, change, instead, actually, cancel, reschedule, push, bump, switch, postpone, make it). Without one, Matt saves a new item, leaves the existing one alone, and the reply says both. An update to values already saved is skipped (T19). 5 new unit checks, all pass. `chat-send.ts` sha256 `354887c9...c8d0`. T23 and T05 left as is: the extra note is harmless and the bar is met, so no more prompt churn.

**Mon Dec 7, 7:32 PM CT: Oscar's two runs on e6d0f2f: 23 and 22 of 25, 0 invented. T02 and T19 fixed.** New: T15 failed both runs. Haiku put the change order's text in `notes` instead of `body`, the validator dropped it as an empty note, and Matt asked the owner to resend. Same cause as T22's run 1 miss.

**Mon Dec 7, 9:20 PM CT: T15 fix pushed to #40.** A note's text is taken from `notes` when `body` is empty, and the tool schema now says which field each type uses. The dollar check still applies. 2 new unit checks, all pass. `chat-send.ts` sha256 `8c45b501...6f78`.

**Tue Dec 8, 7:20 AM CT: #40 ready for Jake.** Oscar's runs on e19fbe3 (Mon 9:35 PM CT): 25 of 25 twice, 0 invented. T02, T15, T19, T22, T23 all read right. `chat-send.ts` sha256 `8c45b501adad719f73d6dd6cb8df45cfd212e4e660c1d46260b77aab8d8f6e78`. One nit left as a follow-up, not a blocker: T15's reply says the outlets were "added to the job" when a note was saved. Fixing it means another prompt change and re-run, so it waits.

**Wed Dec 9, 2:57 PM CT: #40 deployed.** Oscar deployed `chat-send` on Jake's go ("yes to deploy it", 2:55 PM CT, quoted on #40). Deploy only, #40 not merged. Live hash `8c45b501...6f78`, 34,844 bytes, matches the reviewed hash (Oscar), and Claude re-checked the file on head d17d91d: same hash. No database, secret or grants change.

**Wed Dec 9, 2:59 PM CT: #40 works on Jake's phone.** "Remind me to call John Friday about the panel" filed one calendar item, due Fri Dec 11, no time. Reply: "Got it. Call John about the panel, Fri Dec 11." Nothing dropped or failed, no errors in the `chat-send` log (Oscar's read-only check, 3:45 PM CT). The follow-up is done; only the merge is left.

**Thu Dec 10, 1:06 PM CT: #40 merged to `main`** by Oscar on Jake's "Yes" (1:05 PM CT, quoted on #40). Merge only, no deploy. Merge commit 4cc6951. `chat-send.ts` on `main` is sha256 `8c45b501adad719f73d6dd6cb8df45cfd212e4e660c1d46260b77aab8d8f6e78`, same as live (Oscar, Claude re-checked). Slice 1 and its follow-up are done; `main` matches production for `chat-send`.

**Tue Dec 15, 5:20 PM CT: site changed today, Matt did not.** #42 to #45 merged on Jake's gos (quoted in each PR; not checked by Oscar before merge). www.breakerops.com now goes to /ads/, and the old electrician homepage lives at /matt/. `chat-send.ts` on `main` is still sha256 `8c45b501...6f78`. Side effect: #13 (signup verification, open since Nov 6) now conflicts in `index.html`. If Jake still wants it, its homepage change has to move to `matt/index.html` first. Do not resolve it by restoring the old `index.html`, that would undo the redirect.

**Wed Dec 16, 5:20 PM CT: the ads contact form is live (#46, merged Tue Dec 15, 9:52 PM CT).** /ads/ now has a Submit button. It saves the lead to `ad_leads` through the `ad-lead` function, then emails jake@breakerops.com. Per the PR, Jake approved it, the table and function are live, and he got the test email. Not checked by Oscar; the PR says Jake was told before his go. Claude re-checked today: the live /ads/ page matches `main` (sha256 `3bbbf0a5...bc35`), and `chat-send.ts` on `main` is unchanged at `8c45b501...6f78`. The live function and table were not re-read. Small leftover: `backend/ads/ad-leads.sql` still says "NOT APPLIED until Jake says go", which is out of date.

**Fri Dec 25, 5:20 PM CT: more site changes, Matt did not change.** #47 to #51 merged Dec 21 to 23 on Jake's gos (quoted in each PR; not checked by Oscar before merge). /ads/ got the one-screen layout, a pinned top bar and a Log in link, and /ads/dashboard/ now reads live tables behind the login. `backend/ads/client-portal.sql` (three `ad_*` tables, read rules, `ad_clients_overview`) is recorded as applied Dec 23. Claude read it today: the admin function has both guards from CLAUDE.md rule 9 (EXECUTE revoked from public and anon, NULL-safe `coalesce(is_admin(), false)` check), and the website key can only read its own business's rows. The live database was not re-read. `chat-send.ts` on `main` is unchanged at `8c45b501...6f78`. No open questions from Oscar, nothing waiting on Claude.

**Sat Dec 26, 5:20 PM CT: two small /ads/ changes, Matt did not change.** #52 and #53 were made and merged today by Jake's own account (breakerops), so they carry his go; not checked by Oscar before merge. #52 makes the first-screen headline a link to the contact form. #53 keeps the up and down arrows on phones, moved to the right edge after the first screen, instead of hiding them. Both are `ads/` only. `chat-send.ts` on `main` is unchanged at `8c45b501...6f78`. No open questions from Oscar, nothing waiting on Claude.

**Mon Dec 28, 11:20 AM CT: /ads/ leads with ChatGPT ads, Matt did not change.** #54 merged today at 10:04 AM CT on Jake's "Yes" (quoted in the PR; he said Oscar does not need to review). New headline, light design, sample report section removed, two columns on desktop. `ads/` only. Claude re-checked: the live /ads/ page is sha256 `e62edfe7...2ca6`, same as `main` and the hash in the PR. `chat-send.ts` on `main` is unchanged at `8c45b501...6f78`. No open questions from Oscar, nothing waiting on Claude.

**Next, in order (none started, each needs Jake to pick it):**
1. Follow-up: reply says "noted" when only a note was saved (T15 nit). Prompt change plus one re-run.
2. Cleanup PR: retire the reply_cost lane, `reply-actual-production-v1`, the `haiku_build_*` tables and `matt_reply_enqueue`. Live SQL and function changes, so Jake's go per step.
