import { mutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { v } from "convex/values";

const importedRow = v.object({
  title: v.string(),
  devpostUrl: v.string(),
  description: v.string(),
  website: v.string(),
  desiredPrizes: v.array(v.string()),
  tableNumber: v.string(),
});

function codeFromName(name: string) {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export const upsertResultsCsv = mutation({
  args: {
    hackathonName: v.string(),
    hackathonCode: v.string(),
    rows: v.array(importedRow),
  },
  handler: async (ctx, args) => {
    const code = (args.hackathonCode.trim() || codeFromName(args.hackathonName)).toUpperCase();
    const name = args.hackathonName.trim() || code;
    const existingHackathon = await ctx.db
      .query("hackathons")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    const hackathonId =
      existingHackathon?._id ??
      (await ctx.db.insert("hackathons", {
        name,
        code,
      }));

    if (existingHackathon && existingHackathon.name !== name) {
      await ctx.db.patch(existingHackathon._id, { name });
    }

    let inserted = 0;
    let updated = 0;
    const trackIdsByName = new Map<string, Id<"tracks">>();

    for (const row of args.rows) {
      const desiredPrizes = Array.from(
        new Set(row.desiredPrizes.map((prize) => prize.trim()).filter(Boolean)),
      );
      let trackId: Id<"tracks"> | undefined = undefined;

      for (const prize of desiredPrizes) {
        let prizeTrackId = trackIdsByName.get(prize);
        if (!prizeTrackId) {
          const existingTrack = await ctx.db
            .query("tracks")
            .withIndex("by_hackathon_and_name", (q) =>
              q.eq("hackathonId", hackathonId).eq("name", prize),
            )
            .unique();
          prizeTrackId =
            existingTrack?._id ??
            (await ctx.db.insert("tracks", {
              hackathonId,
              name: prize,
            }));
          trackIdsByName.set(prize, prizeTrackId);
        }
        trackId ??= prizeTrackId;
      }

      const existingSubmission = await ctx.db
        .query("submissions")
        .withIndex("by_hackathon_and_devpost_url", (q) =>
          q.eq("hackathonId", hackathonId).eq("devpostUrl", row.devpostUrl),
        )
        .unique();
      const fields: {
        hackathonId: Id<"hackathons">;
        trackId?: Id<"tracks">;
        teamName: string;
        projectName: string;
        devpostUrl: string;
        description?: string;
        website?: string;
        desiredPrizes: string[];
        tableNumber?: string;
      } = {
        hackathonId,
        teamName: row.title,
        projectName: row.title,
        devpostUrl: row.devpostUrl,
        desiredPrizes,
      };
      if (trackId) fields.trackId = trackId;
      if (row.description) fields.description = row.description;
      if (row.website) fields.website = row.website;
      if (row.tableNumber) fields.tableNumber = row.tableNumber;

      if (existingSubmission) {
        await ctx.db.patch(existingSubmission._id, fields);
        updated += 1;
      } else {
        await ctx.db.insert("submissions", fields);
        inserted += 1;
      }
    }

    return {
      hackathonId,
      inserted,
      updated,
      total: args.rows.length,
    };
  },
});
