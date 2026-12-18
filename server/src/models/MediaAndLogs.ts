import { Schema } from "mongoose";
import { getModel } from "../utils/model.js";

function cleanJson(_doc: unknown, ret: Record<string, unknown>) {
  delete ret._id;
  return ret;
}

const mediaAssetSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    mediaType: { type: String, enum: ["image", "video"], required: true },
    sizeBytes: { type: Number, required: true },
    width: { type: Number },
    height: { type: Number },
    durationSeconds: { type: Number },
    isSamplePlaceholder: { type: Boolean, default: false },
    placeholderLabel: { type: String },
    placeholderColor: { type: String },
    ownershipScope: {
      type: String,
      enum: ["workspace", "client"],
      default: "client",
      index: true,
    },
    clientId: { type: String, index: true },
    tags: { type: [String], default: [] },
    campaignId: { type: String },
    description: { type: String, default: "" },
    storageProvider: {
      type: String,
      enum: ["cloudinary", "local-fallback", "placeholder"],
      default: "placeholder",
    },
    url: { type: String, default: "" },
    publicId: { type: String },
    localFilename: { type: String },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const MediaAssetModel = getModel("MediaAsset", mediaAssetSchema);

const notificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    timestamp: { type: String, required: true },
    read: { type: Boolean, default: false },
    category: {
      type: String,
      enum: ["schedule", "system", "media", "ai", "approval", "task"],
      default: "system",
    },
    actionHref: { type: String },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const NotificationModel = getModel(
  "Notification",
  notificationSchema
);

const activitySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, index: true },
    clientName: { type: String },
    type: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    timestamp: { type: String, required: true },
    platform: { type: String },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const ActivityModel = getModel("Activity", activitySchema);

const aiGenerationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, index: true },
    clientId: { type: String, index: true },
    mode: { type: String, required: true },
    tone: { type: String, required: true },
    language: { type: String, required: true },
    platform: { type: String, required: true },
    prompt: { type: String, required: true },
    outputs: { type: [String], default: [] },
    isDemo: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const AiGenerationModel = getModel(
  "AiGeneration",
  aiGenerationSchema
);

const userPreferencesSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    profile: { type: Schema.Types.Mixed, required: true },
    appearance: { type: Schema.Types.Mixed, required: true },
    posting: { type: Schema.Types.Mixed, required: true },
    notifications: { type: Schema.Types.Mixed, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const UserPreferencesModel = getModel(
  "UserPreferences",
  userPreferencesSchema
);
