import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { toDraftDTO } from "@/lib/dto";
import { Studio } from "./Studio";

export const metadata = { title: "Letter studio" };

export default async function StudioPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const letter = await prisma.letter.findFirst({ where: { id, ownerId: user.id, deletedAt: null } });
  if (!letter) notFound();
  if (letter.status !== "DRAFT") redirect(`/app/letters/${id}`);
  return <Studio initial={toDraftDTO(letter)} />;
}
