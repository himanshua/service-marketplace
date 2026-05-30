import express from "express";

const router = express.Router();
const DELIVERY_STATUS_CACHE_LIMIT = 1000;
const DELIVERY_STATUS_RANK = {
  failed: 4,
  read: 3,
  delivered: 2,
  sent: 1,
  message_received: 0,
};
const deliveryStatusByWamid = new Map();

function shouldReplaceStatus(previous, next) {
  if (!previous) return true;

  const prevRank = DELIVERY_STATUS_RANK[previous.status] ?? -1;
  const nextRank = DELIVERY_STATUS_RANK[next.status] ?? -1;
  if (nextRank > prevRank) return true;
  if (nextRank < prevRank) return false;

  const prevTs = Number(previous.timestamp || 0);
  const nextTs = Number(next.timestamp || 0);
  return Number.isFinite(nextTs) && nextTs >= prevTs;
}

function updateDeliveryCache(record) {
  const wamid = String(record?.wamid || "").trim();
  if (!wamid) return;

  const next = {
    wamid,
    status: String(record?.status || "").trim().toLowerCase(),
    timestamp: String(record?.timestamp || "").trim(),
    recipient: String(record?.recipient || "").trim(),
    from: String(record?.from || "").trim(),
    errors: Array.isArray(record?.errors) ? record.errors : [],
    updatedAt: new Date().toISOString(),
  };

  const prev = deliveryStatusByWamid.get(wamid);
  if (!shouldReplaceStatus(prev, next)) return;

  deliveryStatusByWamid.set(wamid, next);
  if (deliveryStatusByWamid.size > DELIVERY_STATUS_CACHE_LIMIT) {
    const firstKey = deliveryStatusByWamid.keys().next().value;
    if (firstKey) deliveryStatusByWamid.delete(firstKey);
  }
}

export function registerOutgoingWhatsAppMessage({ wamid, recipient, provider = "meta" }) {
  const trimmedWamid = String(wamid || "").trim();
  if (!trimmedWamid) return;

  updateDeliveryCache({
    wamid: trimmedWamid,
    status: "sent",
    recipient: String(recipient || "").trim(),
    from: "",
    errors: [],
    timestamp: String(Math.floor(Date.now() / 1000)),
    provider,
  });
}

function normalizeStatusRecords(body) {
  const records = [];
  const entries = Array.isArray(body?.entry) ? body.entry : [];

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change?.value || {};
      const statuses = Array.isArray(value?.statuses) ? value.statuses : [];

      for (const status of statuses) {
        records.push({
          object: body?.object || "",
          field: change?.field || "",
          wamid: status?.id || "",
          status: status?.status || "",
          recipient: status?.recipient_id || "",
          conversationId: status?.conversation?.id || "",
          pricingCategory: status?.pricing?.category || "",
          errors: status?.errors || [],
          timestamp: status?.timestamp || "",
          metadata: {
            displayPhoneNumber: value?.metadata?.display_phone_number || "",
            phoneNumberId: value?.metadata?.phone_number_id || "",
          },
        });
      }

      const messages = Array.isArray(value?.messages) ? value.messages : [];
      for (const message of messages) {
        records.push({
          object: body?.object || "",
          field: change?.field || "",
          wamid: message?.id || "",
          status: "message_received",
          from: message?.from || "",
          type: message?.type || "",
          timestamp: message?.timestamp || "",
          metadata: {
            displayPhoneNumber: value?.metadata?.display_phone_number || "",
            phoneNumberId: value?.metadata?.phone_number_id || "",
          },
        });
      }
    }
  }

  return records;
}

router.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  const expectedToken = String(process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "").trim();

  if (mode === "subscribe" && expectedToken && token === expectedToken) {
    return res.status(200).send(challenge || "ok");
  }

  return res.status(403).json({ message: "Webhook verification failed" });
});

router.get("/webhook/status/:wamid", (req, res) => {
  const wamid = String(req.params?.wamid || "").trim();
  if (!wamid) {
    return res.status(400).json({ found: false, message: "wamid is required" });
  }

  const record = deliveryStatusByWamid.get(wamid);
  if (!record) {
    return res.status(200).json({ found: false, wamid });
  }

  return res.status(200).json({ found: true, ...record });
});

router.post("/webhook", (req, res) => {
  const records = normalizeStatusRecords(req.body || {});

  if (records.length) {
    for (const record of records) {
      updateDeliveryCache(record);
      const party = record.recipient || record.from || "";
      console.info(
        `WhatsApp delivery update wamid=${record.wamid || "-"} status=${record.status || "-"} party=${party || "-"} phoneNumberId=${record.metadata?.phoneNumberId || "-"}`
      );
      console.info("WhatsApp webhook status", record);
    }
  } else {
    console.info("WhatsApp webhook payload", {
      object: req.body?.object || "",
      keys: Object.keys(req.body || {}),
    });
  }

  return res.status(200).send("ok");
});

export default router;
