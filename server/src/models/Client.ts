import { Schema } from "mongoose";
import { getModel } from "../utils/model.js";

function cleanJson(_doc: unknown, ret: Record<string, unknown>) {
  delete ret._id;
  return ret;
}

const clientSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    brandName: { type: String, required: true, trim: true },
    logoText: { type: String, required: true, trim: true },
    brandColor: { type: String, required: true },
    logoImageUrl: { type: String, default: "" },
    industry: { type: String, required: true, trim: true },
    contactName: { type: String, required: true, trim: true },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    website: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Lead", "Onboarding", "Active", "Paused", "Completed"],
      default: "Active",
    },
    startDate: { type: String, required: true },
    contractEndDate: { type: String, default: "" },
    servicesProvided: { type: [String], default: [] },
    monthlyContentTarget: { type: Number, default: 12 },
    internalNotes: { type: String, default: "" },
    brandDescription: { type: String, default: "" },
    archived: { type: Boolean, default: false, index: true },
    isDemo: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const ClientModel = getModel("Client", clientSchema);

const brandKitSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, unique: true, index: true },
    brandVoice: { type: String, default: "" },
    preferredLanguage: {
      type: String,
      enum: ["English", "Hindi", "Hinglish"],
      default: "English",
    },
    targetAudience: { type: String, default: "" },
    industry: { type: String, default: "" },
    brandColors: { type: [String], default: [] },
    typographyPreferences: { type: String, default: "" },
    productsOrServices: { type: String, default: "" },
    keySellingPoints: { type: String, default: "" },
    contentPillars: { type: [String], default: [] },
    preferredCta: { type: String, default: "" },
    restrictedWords: { type: [String], default: [] },
    hashtagPreferences: { type: [String], default: [] },
    brandGuidelines: { type: String, default: "" },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const BrandKitModel = getModel("BrandKit", brandKitSchema);

const clientNoteSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "" },
    category: {
      type: String,
      enum: ["Internal", "Meeting Summary", "Strategy"],
      default: "Internal",
    },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, toJSON: { transform: cleanJson } }
);

export const ClientNoteModel = getModel("ClientNote", clientNoteSchema);
