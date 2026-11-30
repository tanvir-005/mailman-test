import Link from "next/link";
import { Chip } from "@/components/ui";
import { Button } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { STATUS_META, displayStatus, formatDate } from "@/lib/letter-status";
import { getTheme } from "@/themes";
import shell from "@/components/shell/shell.module.css";
import { createLetterAction } from "./actions";

export const metadata = { title: "My letters" };

export default async function MyLetters({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser();
  const { error } = await searchParams;
  const letters = await prisma.letter.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <main className={shell.page}>
      <div className={shell.pageHead}>
        <div>
          <h1 className={shell.title}>My letters</h1>
          <p className={shell.sub}>Everything you’ve written and sent.</p>
        </div>
        <form action={createLetterAction}>
          <Button type="submit" size="lg">Write a new letter</Button>
        </form>
      </div>

      {error === "too_many_drafts" ? (
        <p className={`${shell.notice}`} role="alert">
          You have a lot of unfinished drafts. Send or delete a few before starting another.
        </p>
      ) : null}

      {letters.length === 0 ? (
        <div className={shell.empty}>
          <h2>No letters yet</h2>
          <p>Start with a few words for someone. It only takes a minute.</p>
          <form action={createLetterAction}>
            <Button type="submit">Write your first letter</Button>
          </form>
        </div>
      ) : (
        <div className={shell.cardGrid}>
          {letters.map((l) => {
            const status = displayStatus(l);
            const meta = STATUS_META[status];
            const theme = getTheme(l.themeId);
            const href = l.status === "DRAFT" ? `/app/letters/${l.id}/studio` : `/app/letters/${l.id}`;
            return (
              <Link key={l.id} href={href} className={shell.letterCard}>
                <div className={shell.row} style={{ justifyContent: "space-between" }}>
                  <Chip tone={meta.tone}>{meta.label}</Chip>
                  <span className={shell.swatch} aria-hidden="true">
                    <i style={{ background: theme.vars["--env-back"] }} />
                    <i style={{ background: theme.vars["--env-flap"] }} />
                    <i style={{ background: theme.vars["--seal-color"] }} />
                  </span>
                </div>
                <h2 className={shell.cardTitle}>
                  {l.title.trim() || (l.recipientName.trim() ? `To ${l.recipientName.trim()}` : "Untitled letter")}
                </h2>
                <p className={`${shell.muted} ${shell.small}`}>
                  {l.status === "DRAFT"
                    ? `Edited ${formatDate(l.updatedAt)}`
                    : status === "opened"
                      ? `Opened ${l.openCount} time${l.openCount === 1 ? "" : "s"}`
                      : `Sent ${formatDate(l.sentAt)}`}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
