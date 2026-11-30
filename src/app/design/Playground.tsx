"use client";
import { useEffect, useState } from "react";
import { Button, Card, Checkbox, Chip, Input, Modal, Select, Stepper, Textarea, useToast } from "@/components/ui";
import { useFoldMeasurer } from "@/components/letter/measure";

const STEPS = [
  { id: "to", label: "To whom" },
  { id: "write", label: "Write" },
  { id: "look", label: "Look" },
  { id: "lock", label: "Lock" },
  { id: "send", label: "Send" },
];

const SAMPLE =
  "I hope this note finds you well and that the days have been kind to you lately. I wanted to tell you how much our long talks mean to me, and how often I think about the summer we spent walking by the river, laughing at nothing at all. Thank you for being such a steady friend through every season, the quiet ones and the loud ones alike. ".repeat(4);

/** Shows how much ordinary English text fits in each fold, using the real fonts in your browser. */
function FoldCapacity() {
  const { ready, fontVersion, fitText } = useFoldMeasurer();
  const [rows, setRows] = useState<Array<{ fold: number; chars: number; words: number }>>([]);

  useEffect(() => {
    if (!ready) return;
    const content = { recipientName: "Maya", panels: ["", "", ""], signature: "With love, Sam" };
    setRows(
      [0, 1, 2].map((i) => {
        const fitted = fitText(i, SAMPLE, content);
        return { fold: i + 1, chars: fitted.length, words: fitted.trim().split(/\s+/).length };
      }),
    );
  }, [ready, fontVersion, fitText]);

  return (
    <Card style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontSize: "1.5rem" }}>Fold capacity (real fonts)</h2>
      <p style={{ color: "var(--text-muted)" }}>
        Plain English prose that fits in each fold, with a greeting in fold 1 and a signature in fold 3.
      </p>
      {rows.length === 0 ? <p>Measuring…</p> : rows.map((r) => (
        <p key={r.fold}>Fold {r.fold}: about {r.words} words ({r.chars} characters)</p>
      ))}
      <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
        To change capacity, edit the sizes in <code>src/components/letter/Letter.module.css</code> (.type: font-size, line-height, --pad-x, --pad-y).
      </p>
    </Card>
  );
}

export function Playground() {
  const { push } = useToast();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);

  return (
    <main style={{ maxWidth: "var(--content-width)", margin: "0 auto", padding: "var(--space-6) var(--space-4)", display: "grid", gap: "var(--space-6)" }}>
      <h1 style={{ fontSize: "3rem" }}>Design system</h1>

      <Card style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
        <Button size="lg">Large</Button>
      </Card>

      <Card style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Chip>Draft</Chip><Chip tone="info">Sent</Chip><Chip tone="success">Opened</Chip>
        <Chip tone="warning">Expired</Chip><Chip tone="danger">Disabled</Chip>
      </Card>

      <Card style={{ display: "grid", gap: 16 }}>
        <Input label="Recipient name" hint="Shown on the cover" placeholder="e.g. Maya" />
        <Input label="Passcode" error="Use 4 to 12 characters" defaultValue="12" />
        <Select label="Link expires"><option>Never</option><option>After 7 days</option></Select>
        <Checkbox label="Protect with a passcode" description="They’ll need it to open the letter." />
        <Textarea label="With a counter" hint="Type to see it" value={text} maxLength={120} showCount onChange={(e) => setText(e.target.value)} />
      </Card>

      <Card style={{ display: "grid", gap: 16 }}>
        <Stepper steps={STEPS} current={step} />
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))}>Back</Button>
          <Button onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>Next</Button>
        </div>
      </Card>

      <Card style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Button variant="secondary" onClick={() => setOpen(true)}>Open modal</Button>
        <Button variant="secondary" onClick={() => push("Link copied", "success")}>Success toast</Button>
        <Button variant="secondary" onClick={() => push("Something went wrong", "danger")}>Error toast</Button>
      </Card>

      <FoldCapacity />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Retract this letter?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setOpen(false)}>Retract</Button>
          </>
        }
      >
        The link will stop working. You can edit a copy as a new draft.
      </Modal>
    </main>
  );
}
