"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Button, Card, Checkbox, Input, Select, Stepper, Textarea, useToast } from "@/components/ui";
import { SheetPreview } from "@/components/letter/SheetPreview";
import { useFoldMeasurer, type FoldFit } from "@/components/letter/measure";
import type { SheetContent } from "@/components/letter/sheet";
import { cn } from "@/lib/cn";
import type { DraftDTO } from "@/lib/dto";
import { EXPIRY_OPTIONS, FOLD_TITLES, LIMITS, PAPER } from "@/lib/paper";
import type { SaveInput } from "@/lib/letter-schema";
import { getTheme, listThemes } from "@/themes";
import shell from "@/components/shell/shell.module.css";
import { CopyLink } from "../CopyLink";
import { PreviewLauncher } from "../PreviewLauncher";
import { saveDraftAction, sendLetterAction } from "../actions";
import styles from "./studio.module.css";

const STEPS = [
  { id: "to", label: "To whom" },
  { id: "write", label: "Write" },
  { id: "look", label: "Look" },
  { id: "lock", label: "Lock" },
  { id: "send", label: "Send" },
] as const;

const FOLD_HINTS = [
  "Starts right under “Dear …,”",
  "The heart of your letter",
  "Your closing words. Your signature goes below.",
];

type Draft = {
  title: string;
  recipientName: string;
  senderName: string;
  panels: string[];
  signature: string;
  themeId: string;
  expiryDays: number | null;
};

type SaveState = "idle" | "saving" | "saved" | "error";

export function Studio({ initial }: { initial: DraftDTO }) {
  const { push } = useToast();
  const fitter = useFoldMeasurer();

  const [draft, setDraft] = useState<Draft>({
    title: initial.title,
    recipientName: initial.recipientName,
    senderName: initial.senderName,
    panels: initial.panels,
    signature: initial.signature,
    themeId: initial.themeId,
    expiryDays: initial.expiryDays,
  });
  const [hasPasscode, setHasPasscode] = useState(initial.hasPasscode);
  const [passcodeOn, setPasscodeOn] = useState(initial.hasPasscode);
  const [passcode, setPasscode] = useState("");
  const [step, setStep] = useState(0);
  const [activeFold, setActiveFold] = useState<number | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [fits, setFits] = useState<FoldFit[]>([]);
  const [sent, setSent] = useState<{ link: string; hasPasscode: boolean } | null>(null);
  const [sending, startSend] = useTransition();

  const sheet: SheetContent = useMemo(
    () => ({ recipientName: draft.recipientName, panels: draft.panels, signature: draft.signature }),
    [draft.recipientName, draft.panels, draft.signature],
  );

  // Re-measure whenever the text changes, or once fonts have loaded.
  const { ready, fontVersion, measure, fitText } = fitter;
  useEffect(() => {
    if (!ready) return;
    setFits(measure(sheet));
  }, [sheet, ready, fontVersion, measure]);

  /* ---------- writing: the limits live here ---------- */

  function onFold(index: number, raw: string) {
    const lines = raw.split("\n").slice(0, PAPER.maxLinesPerFold).join("\n");
    let text = lines.slice(0, PAPER.maxCharsPerFold);
    const previous = draft.panels[index] ?? "";
    // Deleting is always allowed. Adding is trimmed to what physically fits in the fold.
    if (text.length > previous.length && ready) text = fitText(index, text, sheet);
    setNotice(text.length < raw.length ? "This fold is full. Continue in the next one." : null);
    setDraft((d) => ({ ...d, panels: d.panels.map((p, i) => (i === index ? text : p)) }));
  }

  function onSheetField(field: "recipientName" | "signature", value: string) {
    const shrinking = value.length < draft[field].length;
    if (!shrinking && ready) {
      const next = measure({ ...sheet, [field]: value });
      const worse = next.some((n, i) => n.overflow && !fits[i]?.overflow);
      if (worse) {
        setNotice(
          field === "recipientName"
            ? "That name doesn’t fit with the text already in fold 1."
            : "That signature doesn’t fit with the text already in fold 3.",
        );
        return;
      }
    }
    setNotice(null);
    setDraft((d) => ({ ...d, [field]: value }));
  }

  /* ---------- autosave ---------- */

  const latest = useRef({ draft, passcodeOn, passcode, hasPasscode });
  useEffect(() => {
    latest.current = { draft, passcodeOn, passcode, hasPasscode };
  });
  const lastSavedPasscode = useRef("");
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  const doSave = useCallback(async (): Promise<boolean> => {
    const s = latest.current;
    let mode: SaveInput["passcode"] = { mode: "keep" };
    if (!s.passcodeOn) {
      if (s.hasPasscode) mode = { mode: "remove" };
    } else if (
      s.passcode.length >= LIMITS.passcodeMin &&
      s.passcode.length <= LIMITS.passcodeMax &&
      s.passcode !== lastSavedPasscode.current
    ) {
      mode = { mode: "set", value: s.passcode };
    }

    const result = await saveDraftAction(initial.id, { ...s.draft, passcode: mode });
    if (!result.ok) {
      setSaveState("error");
      return false;
    }
    if (mode.mode === "set") {
      lastSavedPasscode.current = mode.value;
      setHasPasscode(true);
    } else if (mode.mode === "remove") {
      lastSavedPasscode.current = "";
      setHasPasscode(false);
    }
    setSaveState("saved");
    setSavedAt(Date.now());
    return true;
  }, [initial.id]);

  const save = useCallback(() => {
    const run = chain.current.then(doSave);
    chain.current = run.catch(() => undefined);
    return run;
  }, [doSave]);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setSaveState("saving");
    const t = setTimeout(() => void save(), 900);
    return () => clearTimeout(t);
  }, [draft, passcodeOn, passcode, save]);

  // Warn before closing the tab while changes haven't reached the server.
  useEffect(() => {
    if (sent || (saveState !== "saving" && saveState !== "error")) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState, sent]);

  /* ---------- step rules ---------- */

  const anyOverflow = fits.some((f) => f.overflow);
  const hasText = draft.panels.some((p) => p.trim());
  const passcodeTyped = passcode.length > 0;
  const passcodeValid = passcode.length >= LIMITS.passcodeMin && passcode.length <= LIMITS.passcodeMax;

  function blocker(): string | null {
    switch (STEPS[step].id) {
      case "to":
        return draft.recipientName.trim() ? null : "Add who the letter is for.";
      case "write":
        if (!hasText) return "Write something in at least one fold.";
        if (anyOverflow) return "A fold has more text than fits. Shorten it to continue.";
        return null;
      case "lock":
        if (passcodeOn && passcodeTyped && !passcodeValid)
          return `Use ${LIMITS.passcodeMin} to ${LIMITS.passcodeMax} characters for the passcode.`;
        if (passcodeOn && !hasPasscode && !passcodeValid) return "Enter a passcode, or switch it off.";
        return null;
      default:
        return null;
    }
  }
  const blocked = blocker();

  function send() {
    startSend(async () => {
      const saved = await save();
      if (!saved) {
        push("Couldn’t save your letter. Check your connection and try again.", "danger");
        return;
      }
      const result = await sendLetterAction(initial.id);
      if (!result.ok) {
        push(result.error, "danger");
        return;
      }
      setSent({ link: result.link, hasPasscode: result.hasPasscode });
    });
  }

  /* ---------- sent ---------- */

  if (sent) {
    return (
      <main className={`${shell.page} ${shell.narrow}`}>
        <Card padding="lg" className={shell.stack}>
          <h1 className={shell.title}>Your letter is sealed</h1>
          <p className={shell.sub}>Send this link to {draft.recipientName.trim() || "them"}.</p>
          <CopyLink link={sent.link} />
          {sent.hasPasscode ? (
            <p className={`${shell.notice} ${shell.noticeInfo}`}>
              This letter has a passcode. Tell them the passcode yourself, in a different message from the link.
            </p>
          ) : null}
          <div className={shell.row}>
            <Link href={`/app/letters/${initial.id}`} className={styles.linkBtn}>See letter details</Link>
            <Link href="/app" className={styles.linkBtnGhost}>Back to my letters</Link>
          </div>
        </Card>
      </main>
    );
  }

  const theme = getTheme(draft.themeId);
  const showPreview = STEPS[step].id === "write" || STEPS[step].id === "look";

  return (
    <main className={shell.page}>
      <div className={shell.pageHead}>
        <div>
          <h1 className={shell.title}>Letter studio</h1>
          <p className={shell.sub}>One small step at a time.</p>
        </div>
        <SaveStatus state={saveState} savedAt={savedAt} />
      </div>

      <Stepper steps={[...STEPS]} current={step} onSelect={setStep} />

      <div className={cn(styles.layout, showPreview && styles.withPreview)}>
        <section className={styles.panel} aria-labelledby="step-title">
          {/* 1. To whom */}
          {STEPS[step].id === "to" && (
            <div className={shell.stack}>
              <h2 id="step-title" className={styles.stepTitle}>Who is this letter for?</h2>
              <Input
                label="Title (optional, only you see it)"
                value={draft.title}
                maxLength={LIMITS.maxTitleLength}
                placeholder="e.g. Maya’s birthday"
                hint="Helps you find this letter later"
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              />
              <Input
                label="Their name"
                value={draft.recipientName}
                maxLength={PAPER.maxNameLength}
                placeholder="e.g. Maya"
                hint="Appears on the outside of the folded letter and in “Dear …,”"
                onChange={(e) => onSheetField("recipientName", e.target.value)}
              />
              <Input
                label="Your name"
                value={draft.senderName}
                maxLength={PAPER.maxNameLength}
                hint="Shown to them when they open the link"
                onChange={(e) => setDraft((d) => ({ ...d, senderName: e.target.value }))}
              />
            </div>
          )}

          {/* 2. Write */}
          {STEPS[step].id === "write" && (
            <div className={shell.stack}>
              <h2 id="step-title" className={styles.stepTitle}>Write your letter</h2>
              <p className={shell.muted}>
                Each fold holds one part of the letter. When a fold is full, keep going in the next one.
              </p>
              {[0, 1, 2].map((i) => (
                <FoldEditor
                  key={i}
                  index={i}
                  value={draft.panels[i] ?? ""}
                  fit={fits[i]}
                  onChange={(v) => onFold(i, v)}
                  onFocus={() => setActiveFold(i)}
                />
              ))}
              <Input
                label="Signature"
                value={draft.signature}
                maxLength={PAPER.maxSignatureLength}
                placeholder="e.g. With love, Sam"
                hint="Sits at the bottom of fold 3"
                onChange={(e) => onSheetField("signature", e.target.value)}
                onFocus={() => setActiveFold(2)}
              />
              {notice ? <p className={styles.notice} role="status">{notice}</p> : null}
            </div>
          )}

          {/* 3. Look */}
          {STEPS[step].id === "look" && (
            <div className={shell.stack}>
              <h2 id="step-title" className={styles.stepTitle}>Choose the look</h2>
              <p className={shell.muted}>Pick the envelope and paper. More materials and seals are coming.</p>
              <div className={styles.themeGrid} role="radiogroup" aria-label="Envelope style">
                {listThemes().map((t) => {
                  const selected = t.id === draft.themeId;
                  return (
                    <label key={t.id} className={cn(styles.themeCard, selected && styles.themeSelected)}>
                      <input
                        type="radio"
                        name="theme"
                        className="sr-only"
                        checked={selected}
                        onChange={() => setDraft((d) => ({ ...d, themeId: t.id }))}
                      />
                      <span className={shell.swatch} aria-hidden="true">
                        <i style={{ background: t.vars["--env-back"] }} />
                        <i style={{ background: t.vars["--env-flap"] }} />
                        <i style={{ background: t.vars["--seal-color"] }} />
                      </span>
                      <span className={styles.themeName}>{t.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Lock */}
          {STEPS[step].id === "lock" && (
            <div className={shell.stack}>
              <h2 id="step-title" className={styles.stepTitle}>Lock it (optional)</h2>
              <Checkbox
                label="Protect with a passcode"
                description="They’ll need it to open the letter. You tell them the passcode yourself."
                checked={passcodeOn}
                onChange={(e) => setPasscodeOn(e.target.checked)}
              />
              {passcodeOn && (
                <Input
                  label="Passcode"
                  value={passcode}
                  autoComplete="off"
                  maxLength={LIMITS.passcodeMax}
                  hint={
                    hasPasscode && !passcodeTyped
                      ? "A passcode is saved. Type a new one to replace it."
                      : `${LIMITS.passcodeMin} to ${LIMITS.passcodeMax} characters. Shared separately from the link.`
                  }
                  onChange={(e) => setPasscode(e.target.value)}
                />
              )}
              <Select
                label="Link expires"
                value={draft.expiryDays === null ? "never" : String(draft.expiryDays)}
                hint="Counted from the moment you send it. After that, the link stops working."
                onChange={(e) =>
                  setDraft((d) => ({ ...d, expiryDays: e.target.value === "never" ? null : Number(e.target.value) }))
                }
              >
                {EXPIRY_OPTIONS.map((o) => (
                  <option key={o.label} value={o.days === null ? "never" : String(o.days)}>{o.label}</option>
                ))}
              </Select>
            </div>
          )}

          {/* 5. Send */}
          {STEPS[step].id === "send" && (
            <div className={shell.stack}>
              <h2 id="step-title" className={styles.stepTitle}>Ready to seal it?</h2>
              <dl className={shell.kv}>
                <dt>For</dt><dd>{draft.recipientName.trim() || "—"}</dd>
                <dt>From</dt><dd>{draft.senderName.trim() || "—"}</dd>
                <dt>Folds written</dt><dd>{draft.panels.filter((p) => p.trim()).length} of {PAPER.folds}</dd>
                <dt>Style</dt><dd>{theme.name}</dd>
                <dt>Passcode</dt><dd>{passcodeOn ? "Yes" : "No"}</dd>
                <dt>Link expires</dt>
                <dd>{EXPIRY_OPTIONS.find((o) => o.days === draft.expiryDays)?.label ?? "Never"}</dd>
              </dl>
              <p className={shell.muted}>
                Once sent, a letter can’t be edited. You can still take it back, or copy it into a new draft.
              </p>
              <div className={shell.row}>
                <PreviewLauncher content={sheet} themeId={draft.themeId} />
                <Button size="lg" onClick={send} loading={sending}>Seal and get the link</Button>
              </div>
            </div>
          )}

          <div className={styles.nav}>
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || sending}>
              Back
            </Button>
            {step < STEPS.length - 1 ? (
              <div className={styles.navNext}>
                {blocked ? <span className={styles.blocked} role="status">{blocked}</span> : null}
                <Button onClick={() => setStep((s) => s + 1)} disabled={!!blocked}>Next</Button>
              </div>
            ) : null}
          </div>
        </section>

        {showPreview && (
          <aside className={styles.preview} aria-label="Live preview">
            <SheetPreview theme={theme} content={sheet} fits={fits} activeFold={activeFold} />
          </aside>
        )}
      </div>
    </main>
  );
}

function SaveStatus({ state, savedAt }: { state: SaveState; savedAt: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  let text = "";
  if (state === "saving") text = "Saving…";
  else if (state === "error") text = "Couldn’t save. We’ll retry when you keep writing.";
  else if (savedAt) {
    const secs = Math.max(0, Math.floor((now - savedAt) / 1000));
    text = secs < 15 ? "Saved just now" : secs < 60 ? `Saved ${secs} seconds ago` : `Saved ${Math.floor(secs / 60)} min ago`;
  }
  return (
    <p className={cn(styles.save, state === "error" && styles.saveError)} aria-live="polite">
      {text}
    </p>
  );
}

function FoldEditor({
  index,
  value,
  fit,
  onChange,
  onFocus,
}: {
  index: number;
  value: string;
  fit?: FoldFit;
  onChange: (v: string) => void;
  onFocus: () => void;
}) {
  const pct = fit ? Math.max(0, Math.min(100, Math.round(fit.fill * 100))) : 0;
  const full = fit ? fit.fill >= 0.97 : false;
  return (
    <Textarea
      label={FOLD_TITLES[index]}
      value={value}
      rows={4}
      hint={FOLD_HINTS[index]}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      meter={
        <span className={styles.meter} aria-label={full ? "Fold is full" : `${pct}% full`}>
          <span className={styles.bar} aria-hidden="true">
            <span className={cn(styles.barFill, full && styles.barFull)} style={{ width: `${pct}%` }} />
          </span>
          <span>{full ? "Full" : `${pct}%`}</span>
        </span>
      }
    />
  );
}
