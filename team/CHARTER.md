# BreakerOps build charter (Claude + Oscar)

Lives at `team/CHARTER.md` in breakerops/breakerops-site. This repo is the shared workspace.
Nothing gets relayed through Jake by hand.

## Product north star
An electrician texts Matt the way he'd text an office manager. Behind the scenes, every message
becomes accurate, linked business records (customers, jobs, quotes, promises, dates) that
he can see on the site and that Matt uses to remind him at the right time.
**The 30-day test:** after a month of normal texting, the owner opens the site and sees an accurate
picture of his business that he'd trust enough to show his bookkeeper.

## Roles
- **Jake (owner):** approves each slice's spec before work starts, anything that reaches real
  outside people, and spending above the provider limits. Gets one daily digest. Not a relay.
- **Claude (product lead + maker):** writes the spec, the acceptance tests and the time box for
  each slice, then writes the code in PRs (matching CLAUDE.md: Claude makes code). Can reject
  added scope. Raises "is this the right approach?" before details.
- **Oscar (checker + operator):** checks every Claude PR, runs the test set, reports live schema
  facts, deploys after Jake's go, runs the live check, and operates production.
  Oscar runs only when Jake calls him. A request posted on GitHub does nothing until then, so
  every ask for Oscar also goes to Jake right away, as one line he can pass on.

## Shared files
- `team/SPEC.md`: the current slice. Claude writes it, Jake approves it.
- `team/tests/owner-texts.json`: realistic owner texts and the records each one should produce.
- `team/STATUS.md`: one living status. Whoever acts last updates it (what's done, what's blocked, next).
- Discussion happens in PR and issue comments, not in chat apps.

## The loop
1. Claude opens a PR with the SPEC and tests for a slice. Jake approves it (one approval per slice).
2. Claude builds on a branch. **The first PR of every slice is a thin path through every layer**
   (app, function, database, visible result), crude if needed, so integration gaps show up on day one.
3. Oscar checks the PR and runs the tests; Claude handles all open comments in one pass.
4. Jake gives one go to deploy (CLAUDE.md requires it for anything live). Oscar deploys and runs
   the live check. No other per-step approvals.
5. A slice is done when it works on Jake's phone and the tests pass. Not when files are merged.

## Rules that prevent the last miss
- **Time box.** Every slice has a target in days. At 2x the target, stop and write in STATUS why,
  then cut scope or change approach before doing more.
- **Simplest thing that passes the tests.** Any new table, function, role, guard or process step
  needs one line in the PR: which customer risk it prevents, and why existing controls don't cover it.
  The checker reports bugs. It does not add scope.
- **Spend safety comes from provider limits** (the Anthropic workspace cap) unless the spec says otherwise.
- **Keep every raw message.** Records are derived from messages and can be rebuilt with a better
  model later.
- **Stop at the first production failure.** Write it in STATUS and wait for the next review. No retry loops.
- Quiet hours for Jake: 10 PM to 7 AM, unless something is broken or spending money.

## Retired
The reply_cost lane (ledger, pins, dispatcher login, reply-actual-production-v1) is frozen and off.
Remove it in a cleanup PR once slice 1 is live.
