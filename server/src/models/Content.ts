import { Schema } from "mongoose";
import { getModel } from "../utils/model.js";

function cleanJson(_doc: unknown, ret: Record<string, unknown>) {
  delete ret._id;
  return ret;
}

const approvalRecordSchema = new Schema(
  {
    status: {
      type: String,
      enum: [
        "Not Submitted",
        "Pending Review",
        "Approved",
        "Changes Requested",
        "Rejected",
      ],
      default: "Not Submitted",
    },
    submittedAt: { type: String },
    decisionAt: { type: String },
    reviewerName: { type: String },
    feedback: { type: String },
  },
  { _id: false }
);

const postSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    campaignId: { type: String, index: true },
    title: { type: String, required: true, trim: true },
    caption: { type: String, default: "" },
    hashtags: { type: [String], default: [] },
    platforms: { type: [String], default: [] },
    mediaIds: { type: [String], default: [] },
    scheduledDate: { type: String, default: "" },
    scheduledTime: { type: String, default: "10:00" },
    contentPillar: { type: String },
    contentFormat: {
      type: String,
      enum: ["Reel", "Carousel", "Story", "Image", "Video", "Text"],
      default: "Image",
    },
    workflowStage: {
      type: String,
      enum: [
        "Ideas",
        "Brief Ready",
        "Writing",
        "Designing",
        "Internal Review",
        "Client Approval",
        "Approved",
        "Scheduled",
        "Published",
        "Changes Requested",
        "Rejected",
        "Failed",
      ],
      default: "Ideas",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    dueDate: { type: String },
    assignee: { type: String },
    status: {
      type: String,
      enum: ["Draft", "Scheduled", "Published", "Failed"],
      default: "Draft",
      index: true,
    },
    approval: {
      type: approvalRecordSchema,
      default: () => ({ status: "Not Submitted" }),
    },
    notes: { type: String },
    publishOutcomeNote: { type: String },
    legacyUnassigned: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const PostModel = getModel("Post", postSchema);

const campaignSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    objective: { type: String, default: "" },
    description: { type: String, default: "" },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    platforms: { type: [String], default: [] },
    targetAudience: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Planning", "Active", "Paused", "Completed"],
      default: "Planning",
    },
    contentTarget: { type: Number, default: 8 },
    notes: { type: String, default: "" },
    isDemo: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const CampaignModel = getModel("Campaign", campaignSchema);

const socialAccountSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    platform: { type: String, required: true },
    accountName: { type: String, required: true, trim: true },
    handle: { type: String, required: true, trim: true },
    connectionStatus: {
      type: String,
      enum: ["Demo Connected", "Needs Attention", "Disconnected"],
      default: "Demo Connected",
    },
    isDemo: { type: Boolean, default: true },
    lastActivity: { type: String, required: true },
    followersCount: { type: Number, default: 0 },
    bio: { type: String, default: "" },
    category: { type: String, default: "" },
    integrationNote: { type: String },
    legacyUnassigned: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const SocialAccountModel = getModel("SocialAccount", socialAccountSchema);
