import mongoose from "mongoose";

const tarotSessionSchema = new mongoose.Schema(
  {
    spreadType: { type: String, enum: ["quick", "full"], required: true },
    email: { type: String, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    orderId: { type: String, trim: true },
    paymentStatus: { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
    cards: [{ type: mongoose.Schema.Types.ObjectId, ref: "TarotCard" }],
    metadata: { type: Map, of: String },
  },
  { timestamps: true }
);

tarotSessionSchema.index({ orderId: 1 }, { unique: true, sparse: true });
tarotSessionSchema.index({ createdAt: 1 });

tarotSessionSchema.set("toJSON", {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("TarotSession", tarotSessionSchema);
