import express from "express";

const router = express.Router();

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

router.post("/webhook", (req, res) => {
  const records = normalizeStatusRecords(req.body || {});

  if (records.length) {
    for (const record of records) {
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
