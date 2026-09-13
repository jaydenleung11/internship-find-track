# Outreach — Structure and the Approval Gate

**No email has been drafted and none will be sent without Jayden approving that specific
draft.** Phase 2 drafting logic is still not built. This file defines the workflow and the
gate so both are settled before any drafting starts.

## Layout

```
outreach/
  _TEMPLATE/          research.md · draft.md · log.md
  pending/            one file per drafted email, AWAITING APPROVAL
  approved/           drafts Jayden has explicitly approved for sending
  sent/               what actually went out, with the date
  <firm-slug>/        per-firm research folder
```

A draft moves `pending/` → `approved/` **only when Jayden says so, per email, by name.**
Nothing moves on a general "looks good" or on approval of a different draft.

## The approval gate

1. Claude writes a draft into `pending/<firm>-<contact-or-role>.md`.
2. The dashboard's Needs Me view lists every file in `pending/` as an open action.
3. Jayden reads, edits, or rejects **each one individually**.
4. Only an explicitly approved draft is eligible to send.

**Claude does not send email.** This is firmer than the brief requires, and deliberately so:

- Claude drafts and hands off. The send is Jayden's action, or at minimum his explicit
  per-email instruction at the moment of sending.
- **No autonomous sender will be built** — no queue that drains on a timer, no batch
  approval that sends without a final per-email confirmation.
- **Follow-ups are new drafts.** A Day 3 or Day 7 follow-up goes through this same gate from
  the start. Nothing is scheduled to send itself.
- Rate limiting is a consequence of the above, not a feature to implement: a handful a day,
  hand-reviewed, which is what a real person sending real emails looks like anyway.

## Blocked before any of this can run

Three things are outstanding and **only Jayden can clear them**:

1. **The Stern account is not connected.** `jal9756@stern.nyu.edu` has no Gmail
   authorization at all, read or send. Nothing Handshake-related is reachable and no send
   path exists.
2. **The send scope does not exist.** The brief calls for a separate, narrower send-capable
   scope on the Stern account only. Claude cannot create, request, or narrow an OAuth scope.
3. **The alias is unverified.** Sending is meant to come from `jayden.leung@stern.nyu.edu`.
   That alias must already be added and verified under the Stern account's Gmail *Send mail
   as* settings. **Claude cannot check this without access to that account.** Per the brief,
   this is being said plainly rather than discovered at send time: if the alias is not set
   up, the From address will not work, and it must be confirmed before the first send.

## Rules that already apply

- **No invented facts.** Every claim traces to `context/background.md` or a sourced firm
  fact in that firm's `research.md`. Anything uncertain is `[VERIFY: ...]`.
- **Never fabricate a referral or a connection.** Not a shared alum, not a mutual contact,
  not a meeting that did not happen. A personalization detail must be something actually
  found and recorded with its source.
- **Named people need a real source.** A banker's name and role go in `research.md` with
  where they came from. Never guess a contact, and never guess an email address format.
- **Short.** A student cold email that runs five paragraphs gets deleted.
- **Contact finding is manual.** See the constraint in `context/design-notes.md` §3. There
  is no contact database, and the `needs-manual-linkedin-lookup` flag exists because the
  LinkedIn alumni search is Jayden's job, not Claude's.
- **Voice source, when drafting starts:** the 26 essays and the voice guide in the
  *Scholarship Find & Apply* project's `context/`. Read only, never modified or copied here.
