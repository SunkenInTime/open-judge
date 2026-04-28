import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getByCode = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("hackathons")
      .withIndex("by_code", (q) => q.eq("code", args.code.toUpperCase()))
      .unique();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    code: v.string(),
    devpostUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("hackathons", {
      name: args.name,
      code: args.code.toUpperCase(),
      devpostUrl: args.devpostUrl,
    });
  },
});
