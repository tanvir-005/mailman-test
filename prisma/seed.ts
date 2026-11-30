import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPasscode } from "../src/lib/passcode";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const PANELS = [
  "A few blooms, a little sky, and a note just for you.",
  "Each fold holds its own part of the letter, so a longer message can unfold one panel at a time, like turning a page.",
  "Wherever this finds you, I hope the sky is as clear as it is here today.",
];

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "demo@mailman.local" },
    update: {},
    create: { email: "demo@mailman.local", name: "Demo Sender" },
  });

  const base = {
    ownerId: user.id,
    status: "SENT" as const,
    recipientName: "Friend",
    senderName: "Demo Sender",
    panels: PANELS,
    signature: "With warmth, Demo",
    sentAt: new Date(),
  };

  // Open link:        /l/demo-letter-token-dev-0001
  await prisma.letter.upsert({
    where: { token: "demo-letter-token-dev-0001" },
    update: {},
    create: { ...base, token: "demo-letter-token-dev-0001" },
  });

  // Passcode "1234": /l/demo-letter-token-dev-0002
  await prisma.letter.upsert({
    where: { token: "demo-letter-token-dev-0002" },
    update: {},
    create: {
      ...base,
      token: "demo-letter-token-dev-0002",
      themeId: "blush",
      passcodeHash: await hashPasscode("1234"),
    },
  });

  console.log("Seeded. Try /l/demo-letter-token-dev-0001 and /l/demo-letter-token-dev-0002 (passcode 1234).");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
