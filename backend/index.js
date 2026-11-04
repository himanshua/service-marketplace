/**
 * Backend entry point
 */
import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import serviceRoutes from "./routes/services.js";
import userRoutes from "./routes/users.js";
import chatRoutes from "./routes/chat.js";
import paypalRoutes from "./routes/paypal.js";
import feedbackRoutes from "./routes/feedback.js";
import tarotRoutes from "./routes/tarot.js";
import maturityRoutes from "./routes/maturity.js";
import enquiriesRoutes from "./routes/enquiries.js";
import astroRoutes from "./routes/astro.js";
import d1MoonCommentRoutes from "./routes/d1MoonComment.js";
import paypalConsultationRoutes from "./routes/paypalConsultation.js";
import cabLocationRoutes from "./routes/cabLocation.js";
import razorpayRoutes from "./routes/razorpay.js";
import whatsappWebhookRoutes from "./routes/whatsappWebhook.js";
import printOrderRoutes from "./routes/printOrders.js";
import cctvInstallationRoutes from "./routes/cctvInstallation.js";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import swaggerJsdoc from "swagger-jsdoc";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { requireTurnstile } from "./middleware/requireTurnstile.js";
dotenv.config();

const app = express();
const blockedScraperUserAgent = /(?:ahrefsbot|semrushbot|mj12bot|dotbot|blexbot|bytespider|gptbot|claudebot|ccbot|amazonbot|meta-externalagent|yandexadditional|dataforseobot)/i;
app.use((req, res, next) => {
  if (blockedScraperUserAgent.test(req.get("user-agent") || "")) {
    return res.status(403).json({ message: "Automated scraping is not allowed." });
  }
  next();
});
app.use(express.json());
const turnstileProtectedPostPaths = [
  /^\/api\/(?:enquiries|enquiry)\/?$/,
  /^\/api\/feedback\/request\/?$/,
  /^\/api\/paypal-consultation\/?$/,
  /^\/api\/(?:print-orders|cctv-installation)\/?$/,
  /^\/api\/auth\/(?:signup|google-login)\/?$/,
  /^\/api\/tarot\/session\/?$/,
  /^\/api\/d1-moon-comment(?:\/[^/]+\/replies)?\/?$/,
];
app.use((req, res, next) => {
  if (req.method === "POST" && turnstileProtectedPostPaths.some((pattern) => pattern.test(req.path))) {
    return requireTurnstile(req, res, next);
  }
  next();
});
app.use(morgan("dev"));
app.set('trust proxy', 1);

const allowedOrigins = [
  "http://localhost:3000",
  "https://service-marketplace-frontend-7x28.vercel.app",
  "https://aheadterra.com",
  "https://www.aheadterra.com"
  // Add any other Vercel preview domains you use
];

function dynamicCorsOrigin(origin, callback) {
  // Allow requests with no origin (like curl, Postman, etc.)
  if (!origin) return callback(null, true);

  let hostname = "";
  try {
    hostname = new URL(origin).hostname.toLowerCase();
  } catch {
    hostname = "";
  }

  // Allow production and any Vercel preview domain
  if (
    allowedOrigins.includes(origin) ||
    /\.vercel\.app$/.test(origin) ||
    hostname === "aheadterra.com" ||
    hostname.endsWith(".aheadterra.com")
  ) {
    return callback(null, true);
  }
  return callback(new Error("Not allowed by CORS"));
}

app.use(cors({
  origin: dynamicCorsOrigin,
  credentials: true,
}));
/*
// Also handle preflight requests
app.options("/*", cors({
  origin: dynamicCorsOrigin,
  credentials: true,
}));
*/
// Simple request log to verify routing
app.use((req, _res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});


// Rate limiting middleware
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Health
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Mount auth routes
import authRoutes from "./routes/auth.js";
app.use("/api/auth", authRoutes);
console.log("Auth routes mounted at /api/auth");

// Mount services routes
app.use("/api/services", serviceRoutes);
console.log("Services routes mounted at /api/services");

app.use("/api/paypal", paypalRoutes);
console.log("PayPal routes mounted at /api/paypal");

app.use("/api/razorpay", razorpayRoutes);
console.log("Razorpay routes mounted at /api/razorpay");

app.use("/api/paypal-consultation", paypalConsultationRoutes);
console.log("Paypal Consultation routes mounted at /api/paypal-consultation");


// Mount users routes
app.use("/api/users", userRoutes);
console.log("Users routes mounted at /api/users");

// Mount chat routes
app.use("/api/chat", chatRoutes);
console.log("Chat routes mounted at /api/chat");

app.use("/api/feedback", feedbackRoutes);
console.log("Feedback routes mounted at /api/feedback");

app.use("/api/tarot", tarotRoutes);
console.log("Tarot routes mounted at /api/tarot");

app.use('/api/maturity', maturityRoutes);
console.log('Maturity routes mounted at /api/maturity');

app.use('/api/enquiries', enquiriesRoutes);
console.log('Enquiries routes mounted at /api/enquiries');

app.use('/api/enquiry', enquiriesRoutes);
console.log('Enquiries alias mounted at /api/enquiry');

app.use('/api/cab-location', cabLocationRoutes);
console.log('Cab location routes mounted at /api/cab-location');

app.use('/api/whatsapp', whatsappWebhookRoutes);
console.log('WhatsApp webhook routes mounted at /api/whatsapp');

app.use('/api/print-orders', printOrderRoutes);
console.log('Print order routes mounted at /api/print-orders');

app.use('/api/cctv-installation', cctvInstallationRoutes);
console.log('CCTV installation routes mounted at /api/cctv-installation');

app.use('/api/cctv-installation', cctvInstallationRoutes);
console.log('CCTV installation routes mounted at /api/cctv-installation');

app.use('/api/astro', astroRoutes);
console.log('Astro routes mounted at /api/astro');

app.use('/api/d1-moon-comment', d1MoonCommentRoutes);
console.log('D1 moon comment routes mounted at /api/d1-moon-comment');

// Swagger setup
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Service Marketplace API",
      version: "1.0.0",
    },
  },
  apis: ["./routes/*.js"], // Path to your route files
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Connect to the database
if (process.env.NODE_ENV !== "test") {
  mongoose
    .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error("Error connecting to MongoDB:", err));
}

// Start + DB connect
async function start() {
  if (process.env.NODE_ENV === "test") return;
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error("FATAL ERROR: MONGO_URI not set in env");
    process.exit(1);
  }
  try {
    await mongoose.connect(mongoUri);
    console.log("MongoDB connected");
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`API listening on port ${port}`));
  } catch (err) {
    console.error("FATAL ERROR: Failed to connect to MongoDB", err.message);
    process.exit(1);
  }
}
start();

app.get("/", (req, res) => {
  res.send("Service Marketplace API is running.");
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Global error handler:", err);
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
  });
});

console.log("[PAYPAL_ENV_CHECK]", {
  PAYPAL_MODE: process.env.PAYPAL_MODE,
  PAYPAL_LIVE_CLIENT_ID: process.env.PAYPAL_LIVE_CLIENT_ID?.slice(0, 6),
  PAYPAL_LIVE_SECRET: process.env.PAYPAL_LIVE_SECRET
    ? process.env.PAYPAL_LIVE_SECRET.slice(0, 3) + "..." + process.env.PAYPAL_LIVE_SECRET.slice(-3)
    : undefined,
});

export default app;
