import mongoose from "mongoose";

const printOrderSchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, trim: true, maxlength: 120, index: true },
    source: { type: String, trim: true, maxlength: 80, default: "print_store" },
    status: { type: String, trim: true, maxlength: 40, default: "details_received" },
    fulfillmentType: { type: String, trim: true, maxlength: 40, default: "physical_print" },
    productSlug: { type: String, trim: true, maxlength: 180 },
    productName: { type: String, trim: true, maxlength: 240 },
    theme: { type: String, trim: true, maxlength: 180 },
    size: { type: String, trim: true, maxlength: 120 },
    frame: { type: String, trim: true, maxlength: 80 },
    paper: { type: String, trim: true, maxlength: 120 },
    customNote: { type: String, trim: true, maxlength: 1000 },
    customImageStatus: { type: String, trim: true, maxlength: 120 },
    digitalDeliveryEmail: { type: String, trim: true, maxlength: 320 },
    printPriceUsd: { type: Number, min: 0 },
    printPriceInrEquivalent: { type: Number, min: 0 },
    shippingRegion: { type: String, trim: true, maxlength: 180 },
    shippingMethod: { type: String, trim: true, maxlength: 180 },
    shippingEstimateUsd: { type: String, trim: true, maxlength: 80 },
    shippingEstimateInr: { type: String, trim: true, maxlength: 80 },
    shippingDelivery: { type: String, trim: true, maxlength: 120 },
    customer: {
      name: { type: String, required: true, trim: true, maxlength: 200 },
      email: { type: String, trim: true, maxlength: 320 },
      phone: { type: String, required: true, trim: true, maxlength: 50 },
      country: { type: String, trim: true, maxlength: 120 },
      city: { type: String, trim: true, maxlength: 120 },
      postalCode: { type: String, trim: true, maxlength: 40 },
      address: { type: String, trim: true, maxlength: 1000 },
    },
    payment: {
      checkoutUrl: { type: String, trim: true, maxlength: 2000 },
      gateway: { type: String, trim: true, maxlength: 80, default: "paypal_razorpay_checkout" },
    },
    meta: {
      ip: { type: String, trim: true, maxlength: 80 },
      userAgent: { type: String, trim: true, maxlength: 512 },
      referer: { type: String, trim: true, maxlength: 2000 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

printOrderSchema.index({ createdAt: -1 });
printOrderSchema.index({ "customer.phone": 1, createdAt: -1 });
printOrderSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.PrintOrder || mongoose.model("PrintOrder", printOrderSchema);