// app/api/notes/route.ts
import { Hono } from "hono";
import { handle } from "hono/vercel";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "@/db";
import { notes } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import type { Context, Next } from "hono";

type Variables = {
  userId: string;
};

// --- Initialize app ---
const app = new Hono<{ Variables: Variables }>().basePath("/api/notes");

// --- Validation schemas ---
const createNoteSchema = z.object({
  title: z.string().min(1, { message: "Title is required" }),
  content: z.string().min(1, { message: "Content is required" }),
  tags: z.array(z.string()).optional(),
});

const updateNoteSchema = z.object({
  title: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
  tags: z.array(z.string()).optional(),
});

// --- Clerk Middleware ---
const clerkAuthMiddleware = async (c: Context<{ Variables: Variables }>, next: Next) => {
  const { userId } = await auth();
  if (!userId) return c.json({ error: "Unauthorized" }, 401);
  c.set("userId", userId); 
  await next();
};

// --- Routes ---

// ✅ Get all notes for logged-in user
app.get("/", clerkAuthMiddleware, async (c) => {
  const userId = c.get("userId");
  const userNotes = await db.query.notes.findMany({
    where: eq(notes.userId, userId),
    orderBy: (notes, { desc }) => [desc(notes.updatedAt)],
  });
  return c.json(userNotes);
});

// ✅ Create new note
app.post("/", clerkAuthMiddleware, zValidator("json", createNoteSchema), async (c) => {
  const userId = c.get("userId");
  const { title, content, tags } = c.req.valid("json");

  const [newNote] = await db
    .insert(notes)
    .values({ userId, title, content, tags })
    .returning();

  return c.json(newNote, 201);
});

// ✅ Get single note by ID
app.get("/:id", clerkAuthMiddleware, async (c) => {
  const userId = c.get("userId");
  const noteId = c.req.param("id");

  const note = await db.query.notes.findFirst({
    where: (notes, { eq, and }) => and(eq(notes.id, noteId), eq(notes.userId, userId)),
  });

  if (!note) return c.json({ error: "Note not found" }, 404);
  return c.json(note);
});

// ✅ Update note
app.put("/:id", clerkAuthMiddleware, zValidator("json", updateNoteSchema), async (c) => {
  const userId = c.get("userId");
  const noteId = c.req.param("id");
  const values = c.req.valid("json");

  const [updatedNote] = await db
    .update(notes)
    .set(values)
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning();

  if (!updatedNote) return c.json({ error: "Note not found or unauthorized" }, 404);
  return c.json(updatedNote);
});

// ✅ Archive (soft delete) note
app.delete("/:id", clerkAuthMiddleware, async (c) => {
  const userId = c.get("userId");
  const noteId = c.req.param("id");

  const [deletedNote] = await db
    .update(notes)
    .set({ isArchived: true })
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning();

  if (!deletedNote) return c.json({ error: "Note not found or unauthorized" }, 404);
  return c.json({ message: "Note archived successfully" });
});

// ✅ Export for Vercel Edge Runtime
export const handler = handle(app);
export default app;
