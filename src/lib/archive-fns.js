import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getDb } from "@/lib/db.server";
import { assertAdmin } from "@/lib/admin-fns";

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

const standingInput = z.object({
  name: z.string().min(1).max(60),
  points: z.number().min(0).max(1000),
  userId: z.string().optional().nullable(),
});

const archiveInput = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(80),
  year: z.number().int().min(2015).max(2100),
  tagline: z.string().max(160).optional(),
  note: z.string().max(200).optional(),
  standings: z.array(standingInput).max(80),
});

export const getArchive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}).optional())
  .handler(async ({ context }) => {
    const db = getDb();
    const [sessions, standings] = await Promise.all([
      db.entities.ArchiveSession.filter({}, { sort: "-year", limit: 50 }).then(asArray),
      db.entities.ArchiveStanding.filter({}, { limit: 2000 }).then(asArray),
    ]);

    return {
      sessions: sessions.map((session) => {
        const rows = standings
          .filter((s) => s.session_id === session.id)
          .sort((a, b) => (b.points || 0) - (a.points || 0) || a.name.localeCompare(b.name, "pt-BR"))
          .map((s) => ({ id: s.id, name: s.name, points: s.points || 0, userId: s.user_id || null }));
        return {
          id: session.id,
          name: session.name,
          year: session.year,
          tagline: session.tagline || "",
          note: session.note || "",
          champion: rows[0] || null,
          standings: rows,
        };
      }),
    };
  });

export const adminSaveArchive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(archiveInput)
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();

    const payload = {
      name: data.name.trim(),
      year: data.year,
      tagline: data.tagline || "",
      note: data.note || "",
    };

    const session = data.id
      ? await db.entities.ArchiveSession.update(data.id, payload)
      : await db.entities.ArchiveSession.create(payload);

    await db.entities.ArchiveStanding.deleteMany({ session_id: session.id });

    const users = asArray(await db.entities.User.list());
    const validUserIds = new Set(users.map((u) => u.id));

    const rows = data.standings.filter((s) => s.name.trim());
    if (rows.length) {
      await db.entities.ArchiveStanding.bulkCreate(
        rows.map((s, index) => ({
          session_id: session.id,
          user_id: s.userId && validUserIds.has(s.userId) ? s.userId : null,
          name: s.name.trim(),
          points: s.points,
          order_index: index,
        })),
      );
    }

    return { ok: true, id: session.id };
  });

export const adminDeleteArchive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = getDb();
    await db.entities.ArchiveStanding.deleteMany({ session_id: data.id });
    await db.entities.ArchiveSession.delete(data.id);
    return { ok: true };
  });