import mongoose from "mongoose";

const d1MoonReplySchema = new mongoose.Schema(
  {
    author: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Anonymous",
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    likes: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const d1MoonCommentSchema = new mongoose.Schema(
  {
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    email: {
      type: String,
      trim: true,
      maxlength: 320,
    },
    moonHouse: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    moonSign: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    ascSign: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    birthDate: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    birthTime: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    birthPlace: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    likes: {
      type: Number,
      default: 0,
      min: 0,
    },
    replies: {
      type: [d1MoonReplySchema],
      default: [],
    },
    meta: {
      ip: { type: String, trim: true, maxlength: 80 },
      userAgent: { type: String, trim: true, maxlength: 512 },
      referer: { type: String, trim: true, maxlength: 2000 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

d1MoonCommentSchema.index({ createdAt: -1 });

export default mongoose.models.D1MoonComment || mongoose.model("D1MoonComment", d1MoonCommentSchema);
