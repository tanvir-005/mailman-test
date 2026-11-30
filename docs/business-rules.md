# Business rules

These are implemented in code. Keep this file in sync when a rule changes.

## Letters
- A **sent letter is immutable**. The sender can **Retract** it (the link stops working) and **Edit as new draft**
  (a copy with a new link). Nobody can read a letter that later silently changes.
- **Delete**: drafts are removed; sent letters are soft-deleted and the link stops working.
- **One letter = one link.** For several recipients, duplicate the letter.
- Limits: 20 sends per user per 24h, 30 open drafts per user.
- Optional expiry (7 / 30 / 90 days) counted from the moment of sending.

## Links and passcodes
- The link is a random 144-bit token. The passcode is an **access gate (scrypt-hashed), not encryption**.
- Letter content is never in the HTML before the passcode is verified server-side.
- Unlock: 5 wrong tries per visitor, or 25 per letter, in 15 minutes triggers a cooldown.
- The sender can change or remove the passcode. Changing it signs out everyone who had unlocked the letter.
- Link previews (WhatsApp etc.) only ever see generic Open Graph text.

## "Opened"
- Counted only when the recipient actually **takes the letter out of the envelope** (a server action),
  never on page load, never for link-preview bots, at most once per 30 minutes per browser.
- Previews (sender preview, studio preview) are never counted.
- Because links can be forwarded, "opened" does not identify who opened it.

## Unavailable letters
Wrong link, retracted, expired, deleted, disabled, or owner suspended all show **one neutral message**.

## Moderation
- Recipients can report a letter (rate-limited, deduplicated per visitor).
- Admins see **metadata only**. Letter text is visible only inside a report, and each view is audit-logged.
- Admin can disable / restore / permanently delete a letter, suspend / unsuspend a user, resolve / dismiss a report.
- Suspending a user signs them out everywhere and makes their sent letters unavailable until unsuspended.
- Admin login: rate-limited; `admin/admin` is refused in production.

## Writing limits
- What limits writing is a **live measurement** of the real text against the real fold size (hidden rig in
  `components/letter/measure.ts`). Typing stops when a fold is full; pasted text is trimmed to fit.
- Server-side hard caps (`lib/paper.ts`) only stop abuse. Add paper types (more folds) in that file.
