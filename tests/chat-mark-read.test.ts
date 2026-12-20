import { beforeEach, describe, expect, it, vi } from "vitest";

const CONVERSATION = "c".repeat(24);
const MEMBER = "a".repeat(24);
const OUTSIDER = "b".repeat(24);

const db = vi.hoisted(() => ({
  members: [] as Array<{ conversationId: string; userId: string; lastReadAt: Date | null }>
}));

// Mimics Prisma on MongoDB: `update` on a missing member row throws P2025, and a malformed id P2023.
vi.mock("../src/db/prisma", () => {
  const assertObjectId = (id: string) => {
    if (!/^[a-f\d]{24}$/i.test(id)) throw new Error("P2023 Malformed ObjectID");
  };
  const find = (where: { conversationId: string; userId: string }) =>
    db.members.filter((m) => m.conversationId === where.conversationId && m.userId === where.userId);
  return {
    prisma: {
      conversationMember: {
        update: async ({ where, data }: { where: { conversationId_userId: { conversationId: string; userId: string } }; data: { lastReadAt: Date } }) => {
          assertObjectId(where.conversationId_userId.conversationId);
          const [row] = find(where.conversationId_userId);
          if (!row) throw new Error("P2025 No record was found for an update.");
          return Object.assign(row, data);
        },
        updateMany: async ({ where, data }: { where: { conversationId: string; userId: string }; data: { lastReadAt: Date } }) => {
          assertObjectId(where.conversationId);
          const rows = find(where);
          rows.forEach((row) => Object.assign(row, data));
          return { count: rows.length };
        }
      }
    }
  };
});

import { markConversationRead } from "../src/modules/chat/chat.service";

beforeEach(() => {
  db.members = [{ conversationId: CONVERSATION, userId: MEMBER, lastReadAt: null }];
});

describe("markConversationRead (socket mark_read)", () => {
  it("records when a member read the conversation", async () => {
    const lastReadAt = await markConversationRead(CONVERSATION, { id: MEMBER, roles: ["student"] });
    expect(lastReadAt).toBeInstanceOf(Date);
    expect(db.members[0].lastReadAt).toEqual(lastReadAt);
  });

  // Production logged P2025 twice: a master admin opened a group they can view but are not a member
  // of, so there was no read position to update.
  it("does nothing for a master admin viewing a conversation they are not a member of", async () => {
    await expect(markConversationRead(CONVERSATION, { id: OUTSIDER, roles: ["master_admin"] })).resolves.toBeNull();
  });

  it("refuses a non-member who is not a master admin with a 403", async () => {
    await expect(markConversationRead(CONVERSATION, { id: OUTSIDER, roles: ["mentor"] })).rejects.toMatchObject({
      statusCode: 403
    });
  });

  it("refuses a malformed conversation id with a 400 instead of reaching the database", async () => {
    await expect(markConversationRead("not-an-id", { id: MEMBER, roles: ["student"] })).rejects.toMatchObject({
      statusCode: 400
    });
    await expect(markConversationRead(undefined, { id: MEMBER, roles: ["student"] })).rejects.toMatchObject({
      statusCode: 400
    });
  });
});
