import { query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: { hackathonId: v.id("hackathons") },
  handler: async (ctx, args) => {
    const submissions = await ctx.db
      .query("submissions")
      .withIndex("by_hackathon", (q) => q.eq("hackathonId", args.hackathonId))
      .collect();

    const rows = await Promise.all(
      submissions.map(async (submission) => {
        const scores = await ctx.db
          .query("scores")
          .withIndex("by_submission", (q) => q.eq("submissionId", submission._id))
          .collect();
        const total = scores.reduce((sum, score) => sum + score.points, 0);
        return { ...submission, total };
      }),
    );

    return rows.sort((a, b) => b.total - a.total);
  },
});
