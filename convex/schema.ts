import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  hackathons: defineTable({
    name: v.string(),
    code: v.string(),
    devpostUrl: v.optional(v.string()),
    workosOrganizationId: v.optional(v.string()),
    createdBy: v.optional(v.string()),
  }).index("by_code", ["code"]),

  tracks: defineTable({
    hackathonId: v.id("hackathons"),
    name: v.string(),
    devpostId: v.optional(v.string()),
  })
    .index("by_hackathon", ["hackathonId"])
    .index("by_hackathon_and_name", ["hackathonId", "name"]),

  criteria: defineTable({
    hackathonId: v.id("hackathons"),
    name: v.string(),
    maxPoints: v.number(),
    order: v.number(),
  }).index("by_hackathon", ["hackathonId"]),

  submissions: defineTable({
    hackathonId: v.id("hackathons"),
    trackId: v.optional(v.id("tracks")),
    teamName: v.string(),
    projectName: v.string(),
    devpostUrl: v.string(),
    devpostId: v.optional(v.string()),
    description: v.optional(v.string()),
    website: v.optional(v.string()),
    desiredPrizes: v.optional(v.array(v.string())),
    tableNumber: v.optional(v.string()),
  })
    .index("by_hackathon", ["hackathonId"])
    .index("by_hackathon_and_devpost_url", ["hackathonId", "devpostUrl"])
    .searchIndex("search_submissions", {
      searchField: "teamName",
      filterFields: ["hackathonId"],
    }),

  judgeSessions: defineTable({
    hackathonId: v.id("hackathons"),
    judgeName: v.string(),
  }).index("by_hackathon", ["hackathonId"]),

  scores: defineTable({
    hackathonId: v.id("hackathons"),
    submissionId: v.id("submissions"),
    criterionId: v.id("criteria"),
    judgeSessionId: v.id("judgeSessions"),
    points: v.number(),
  })
    .index("by_submission", ["submissionId"])
    .index("by_hackathon", ["hackathonId"]),
});
