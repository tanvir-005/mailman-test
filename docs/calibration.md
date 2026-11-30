# Fold capacity and calibration

**How limits work.** The studio measures the real text against the real fold size (hidden rig in
`src/components/letter/measure.ts`). Typing stops when a fold is full and pasted text is trimmed to fit.
Everything on the paper is sized in `em` from one width variable, so capacity is the same on every screen.

**Where to tune.** `src/components/letter/Letter.module.css`, class `.type`:
`font-size: calc(var(--w) / 36)`, `line-height`, `--pad-x`, `--pad-y`.
Larger divisor means smaller text and more words per fold. The folded letter must fit inside the envelope, so the
fold size itself is fixed by the envelope shape.

**Measured here (headless Chromium, stand-in fonts DM Sans + Crimson Text, slightly wider than Jost + Cormorant):**

| | Fold 1 (with greeting) | Fold 2 | Fold 3 (with signature) |
|---|---|---|---|
| Before tuning (7% / 8% padding, line-height 1.55) | ~46 words | ~57 words | ~36 words |
| Now (5% / 7% padding, line-height 1.5, greeting 1.5em) | ~58 words | ~67 words | ~47 words |

That is about 170 words in total. The real fonts should fit a little more. To see the exact numbers on your machine,
open `/design` (development only) and look at "Fold capacity (real fonts)".

**Reading size on phones.** The unfolded sheet is scaled to fit the screen, so its text ends up around 12px on a
phone. The letter therefore offers "Read in large text" (and "Read as plain text" before opening), which shows the
same words at a comfortable size.
