import mongoose from "mongoose";

const tarotCardSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    arcana: { type: String, enum: ["major", "minor"], default: "major" },
    keywords: { type: [String], default: [] },
    upright: { type: String, required: true },
    reversed: { type: String, required: true },
    premiumOnly: { type: Boolean, default: false },
    imageUrl: { type: String },
  },
  { timestamps: true }
);

tarotCardSchema.index({ premiumOnly: 1 });

tarotCardSchema.set("toJSON", {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("TarotCard", tarotCardSchema);
