import { prisma } from "@/lib/prisma";

export type ContactTopic = "question" | "idea" | "feedback" | "other";

export type ContactResult =
  | { ok: true; id: string }
  | { ok: false; error: "missing" | "invalid" | "tooLong" };

const TOPICS = new Set<ContactTopic>([
  "question",
  "idea",
  "feedback",
  "other",
]);

export async function submitContactMessage(input: {
  name: string;
  email: string;
  topic: string;
  body: string;
  userId?: string | null;
}): Promise<ContactResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const body = input.body.trim();
  const topic = input.topic.trim() as ContactTopic;

  if (!name || !email || !body || !topic) {
    return { ok: false, error: "missing" };
  }
  if (!email.includes("@") || email.length < 5) {
    return { ok: false, error: "invalid" };
  }
  if (!TOPICS.has(topic)) {
    return { ok: false, error: "invalid" };
  }
  if (name.length > 80 || email.length > 120 || body.length > 4000) {
    return { ok: false, error: "tooLong" };
  }

  const message = await prisma.contactMessage.create({
    data: {
      name,
      email,
      topic,
      body,
      userId: input.userId ?? null,
    },
  });

  return { ok: true, id: message.id };
}
