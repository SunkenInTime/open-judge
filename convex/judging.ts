import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const startSession = mutation({
  args: {
    hackathonId: v.id("hackathons"),
    judgeName: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("judgeSessions", args);
  },
});

export const searchSubmissions = query({
  args: {
    hackathonId: v.id("hackathons"),
    query: v.string(),
  },
  handler: async (ctx, args) => {
    const term = args.query.trim();
    if (!term) {
      return await ctx.db
        .query("submissions")
        .withIndex("by_hackathon", (q) => q.eq("hackathonId", args.hackathonId))
        .take(25);
    }

    return await ctx.db
      .query("submissions")
      .withSearchIndex("search_submissions", (q) =>
        q.search("teamName", term).eq("hackathonId", args.hackathonId),
      )
      .take(25);
  },
});

export const submitScores = mutation({
  args: {
    hackathonId: v.id("hackathons"),
    submissionId: v.id("submissions"),
    judgeSessionId: v.id("judgeSessions"),
    scores: v.array(
      v.object({
        criterionId: v.id("criteria"),
        points: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    for (const score of args.scores) {
      await ctx.db.insert("scores", {
        hackathonId: args.hackathonId,
        submissionId: args.submissionId,
        judgeSessionId: args.judgeSessionId,
        criterionId: score.criterionId,
        points: score.points,
      });
    }
  },
});
