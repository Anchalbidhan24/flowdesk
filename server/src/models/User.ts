import mongoose, { type Model, Schema } from "mongoose";

export type UserRole = "Super Admin" | "Team Member" | "Client";

export interface IUser {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  assignedClientIds: string[];
  firebaseUid?: string;
  authProvider?: "local" | "firebase";
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

const userSchema = new Schema<IUser>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, select: false },
    role: {
      type: String,
      enum: ["Super Admin", "Team Member", "Client"],
      required: true,
    },
    assignedClientIds: { type: [String], default: [] },
    firebaseUid: { type: String, sparse: true, index: true },
    authProvider: {
      type: String,
      enum: ["local", "firebase"],
      default: "local",
    },
    active: { type: Boolean, default: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  {
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret._id;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

export const UserModel =
  (mongoose.models.User as Model<IUser> | undefined) ??
  mongoose.model<IUser>("User", userSchema);

export interface ISession {
  sid: string;
  userId: string;
  expiresAt: Date;
  revokedAt?: Date | null;
  userAgent?: string;
  createdAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    sid: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    revokedAt: { type: Date, default: null },
    userAgent: { type: String, default: "" },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false }
);

export const SessionModel =
  (mongoose.models.Session as Model<ISession> | undefined) ??
  mongoose.model<ISession>("Session", sessionSchema);

export interface IPasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date | null;
  createdByUserId?: string;
  createdAt: Date;
}

const passwordResetTokenSchema = new Schema<IPasswordResetToken>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    usedAt: { type: Date, default: null },
    createdByUserId: { type: String },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false }
);

export const PasswordResetTokenModel =
  (mongoose.models.PasswordResetToken as Model<IPasswordResetToken> | undefined) ??
  mongoose.model<IPasswordResetToken>(
    "PasswordResetToken",
    passwordResetTokenSchema
  );
