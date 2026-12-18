import { Schema } from "mongoose";
import { getModel } from "../utils/model.js";

function cleanJson(_doc: unknown, ret: Record<string, unknown>) {
  delete ret._id;
  return ret;
}

const taskSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    dueDate: { type: String, required: true },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: ["To Do", "In Progress", "Waiting", "Completed"],
      default: "To Do",
    },
    category: { type: String, default: "Content Production" },
    relatedPostId: { type: String },
    relatedCampaignId: { type: String },
    internalNotes: { type: String, default: "" },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const TaskModel = getModel("Task", taskSchema);

const contentTemplateSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    description: { type: String, default: "" },
    scope: {
      type: String,
      enum: ["workspace", "client"],
      default: "workspace",
      index: true,
    },
    clientId: { type: String, index: true },
    platforms: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    archived: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
    scriptArchetype: { type: String },
    hook: { type: String },
    problem: { type: String },
    mainContent: { type: String },
    benefits: { type: String },
    proofPoints: { type: String },
    cta: { type: String },
    captionStructure: { type: String },
    hashtagSuggestions: { type: [String], default: [] },
    mediaRequirements: { type: String },
    contentPillar: { type: String },
    postingNotes: { type: String },
    calendarEntries: { type: [Schema.Types.Mixed], default: undefined },
    checklistTasks: { type: [Schema.Types.Mixed], default: undefined },
    campaignBlueprint: { type: Schema.Types.Mixed, default: undefined },
    workflowStages: { type: [String], default: undefined },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const ContentTemplateModel = getModel(
  "ContentTemplate",
  contentTemplateSchema
);

const pipelinePresetSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    clientId: { type: String, required: true },
    platform: { type: String, required: true },
    format: { type: String, required: true },
    stage: { type: String, required: true },
    onlyOverdue: { type: Boolean, default: false },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const PipelinePresetModel = getModel(
  "PipelinePreset",
  pipelinePresetSchema
);

const customReminderSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, index: true },
    title: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    dueDate: { type: String, required: true },
    dueTime: { type: String, default: "09:00" },
    relatedPostId: { type: String },
    relatedTaskId: { type: String },
    status: {
      type: String,
      enum: ["active", "snoozed", "completed", "dismissed"],
      default: "active",
    },
    snoozedUntil: { type: String },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const CustomReminderModel = getModel(
  "CustomReminder",
  customReminderSchema
);

const reminderStateSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    snoozedUntil: { type: Schema.Types.Mixed, default: {} },
    dismissedIds: { type: [String], default: [] },
    completedIds: { type: [String], default: [] },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const ReminderStateModel = getModel(
  "ReminderState",
  reminderStateSchema
);
