"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Modal, useToast } from "@/components/ui";
import { LIMITS } from "@/lib/paper";
import { setPasscodeAction } from "./actions";

export function PasscodeDialog({ letterId, hasPasscode }: { letterId: string; hasPasscode: boolean }) {
  const router = useRouter();
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [pending, start] = useTransition();

  function run(passcode: string | null) {
    setError(undefined);
    start(async () => {
      const r = await setPasscodeAction(letterId, passcode);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setOpen(false);
      setValue("");
      push(passcode === null ? "Passcode removed" : "Passcode updated", "success");
      router.refresh();
    });
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {hasPasscode ? "Change passcode" : "Add a passcode"}
      </Button>
      <Modal
        open={open}
        onClose={() => !pending && setOpen(false)}
        title={hasPasscode ? "Change passcode" : "Add a passcode"}
        actions={
          <>
            {hasPasscode ? (
              <Button variant="ghost" onClick={() => run(null)} disabled={pending}>Remove passcode</Button>
            ) : null}
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button onClick={() => run(value)} loading={pending} disabled={value.length < LIMITS.passcodeMin}>Save</Button>
          </>
        }
      >
        <p>
          Anyone who already unlocked the letter will need the new passcode next time. Tell the recipient the
          passcode yourself, separately from the link.
        </p>
        <Input
          label="New passcode"
          value={value}
          minLength={LIMITS.passcodeMin}
          maxLength={LIMITS.passcodeMax}
          autoComplete="off"
          hint={`${LIMITS.passcodeMin} to ${LIMITS.passcodeMax} characters`}
          error={error}
          onChange={(e) => setValue(e.target.value)}
        />
      </Modal>
    </>
  );
}
