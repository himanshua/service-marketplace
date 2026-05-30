import fetch from "node-fetch";

function extractMetaErrorDetails(parsed) {
  const metaError = parsed?.error || null;
  if (!metaError || typeof metaError !== "object") return null;

  return {
    message: metaError.message || "",
    type: metaError.type || "",
    code: metaError.code ?? null,
    errorSubcode: metaError.error_subcode ?? null,
    errorUserTitle: metaError.error_user_title || "",
    errorUserMsg: metaError.error_user_msg || "",
    fbtraceId: metaError.fbtrace_id || "",
  };
}

function buildMetaSendError(result, stageLabel) {
  const details = extractMetaErrorDetails(result?.parsed);
  const leadMessage = details?.errorUserMsg || details?.message || "Meta WhatsApp send failed";
  const codePart = details?.code != null ? ` code=${details.code}` : "";
  const subcodePart = details?.errorSubcode != null ? ` subcode=${details.errorSubcode}` : "";
  const statusPart = result?.status != null ? ` status=${result.status}` : "";
  const stagePart = stageLabel ? ` stage=${stageLabel}` : "";

  const error = new Error(`${leadMessage}${statusPart}${codePart}${subcodePart}${stagePart}`.trim());
  error.metaError = details;
  error.metaStatus = result?.status ?? null;
  error.metaStage = stageLabel || "";
  error.metaRaw = result?.raw || "";
  return error;
}

function firstNonEmptyEnv(...keys) {
  for (const key of keys) {
    const value = String(process.env[key] || "").trim();
    if (value) return value;
  }
  return "";
}

function normalizePhoneToE164India(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return null;

  // If already includes country code 91
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;

  // Typical Indian mobile
  if (digits.length === 10) return `+91${digits}`;

  // Fallback: best-effort E.164 with leading +
  if (digits.length >= 7 && digits.length <= 15) return `+${digits}`;

  return null;
}

function buildEnquiryWhatsAppText(enquiry) {
  const lines = [
    "New enquiry (AheadTerra /19)",
    enquiry?.name ? `Name: ${enquiry.name}` : null,
    enquiry?.phone ? `Phone: ${enquiry.phone}` : null,
    enquiry?.tripType ? `Trip: ${enquiry.tripType}` : null,
    enquiry?.vehicle ? `Vehicle: ${enquiry.vehicle}` : null,
    enquiry?.pickup ? `Pickup: ${enquiry.pickup}` : null,
    enquiry?.drop ? `Drop: ${enquiry.drop}` : null,
    enquiry?.date ? `Date: ${enquiry.date}` : null,
    enquiry?.time ? `Time: ${enquiry.time}` : null,
    enquiry?.passengers ? `Passengers: ${enquiry.passengers}` : null,
    enquiry?.message ? `Msg: ${enquiry.message}` : null,
    enquiry?.sourceUrl ? `Source: ${enquiry.sourceUrl}` : null,
  ].filter(Boolean);

  const text = lines.join("\n");
  return text.length > 3800 ? `${text.slice(0, 3790)}…` : text;
}

async function sendViaTwilio({ toE164, body }) {
  const sid = firstNonEmptyEnv("TWILIO_ACCOUNT_SID", "TWILIO_SID");
  const token = firstNonEmptyEnv("TWILIO_AUTH_TOKEN", "TWILIO_TOKEN");
  const fromRaw = firstNonEmptyEnv("TWILIO_WHATSAPP_FROM", "TWILIO_FROM_WHATSAPP", "WHATSAPP_FROM");
  const from = fromRaw.startsWith("whatsapp:") ? fromRaw : `whatsapp:${fromRaw}`; // supports both +1415.. and whatsapp:+1415..

  if (!sid || !token || !from) {
    throw new Error("Twilio WhatsApp is not configured (missing TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_WHATSAPP_FROM).")
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;

  const params = new URLSearchParams();
  params.set("From", from);
  params.set("To", `whatsapp:${toE164}`);
  params.set("Body", body);

  const auth = Buffer.from(`${sid}:${token}`).toString("base64");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!res.ok) {
    const details = await res.text().catch(() => "");
    throw new Error(`Twilio WhatsApp send failed (${res.status}): ${details}`);
  }

  return res.json().catch(() => ({}));
}

async function sendViaMeta({ toE164, body, textOnly = false }) {
  const token = firstNonEmptyEnv(
    "META_WA_ACCESS_TOKEN",
    "WHATSAPP_CLOUD_API_TOKEN",
    "META_ACCESS_TOKEN",
    "WHATSAPP_PERMANENT_TOKEN",
    "WHATSAPP_TOKEN",
    "FB_WHATSAPP_TOKEN"
  );
  const phoneNumberId = firstNonEmptyEnv(
    "META_WA_PHONE_NUMBER_ID",
    "WHATSAPP_PHONE_NUMBER_ID",
    "META_PHONE_NUMBER_ID",
    "WHATSAPP_BUSINESS_PHONE_NUMBER_ID",
    "FB_WHATSAPP_PHONE_NUMBER_ID"
  );

  if (!token || !phoneNumberId) {
    throw new Error("Meta WhatsApp Cloud API is not configured (missing META_WA_ACCESS_TOKEN/META_WA_PHONE_NUMBER_ID).")
  }

  const url = `https://graph.facebook.com/v19.0/${encodeURIComponent(phoneNumberId)}/messages`;
  const preferTemplateFirst = ["1", "true", "yes", "on"].includes(
    String(firstNonEmptyEnv("WHATSAPP_TEST_MODE", "META_WA_TEST_MODE", "WHATSAPP_USE_TEST_NUMBER") || "")
      .trim()
      .toLowerCase()
  );

  const templateName =
    firstNonEmptyEnv("META_WA_TEMPLATE_NAME", "WHATSAPP_TEMPLATE_NAME", "FB_WHATSAPP_TEMPLATE_NAME") ||
    (preferTemplateFirst ? "hello_world" : "");
  const templateLanguage =
    firstNonEmptyEnv("META_WA_TEMPLATE_LANGUAGE", "WHATSAPP_TEMPLATE_LANGUAGE", "FB_WHATSAPP_TEMPLATE_LANGUAGE") ||
    "en_US";
  const templateParam1 = firstNonEmptyEnv(
    "META_WA_TEMPLATE_PARAM_1",
    "WHATSAPP_TEMPLATE_PARAM_1",
    "FB_WHATSAPP_TEMPLATE_PARAM_1"
  );
  const useBodyAsTemplateParam = ["1", "true", "yes", "on"].includes(
    String(firstNonEmptyEnv("WHATSAPP_TEMPLATE_USE_BODY_AS_PARAM", "META_WA_TEMPLATE_USE_BODY_AS_PARAM") || "")
      .trim()
      .toLowerCase()
  );
  const bodyAsTemplateParam = useBodyAsTemplateParam
    ? String(body || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 900)
    : "";
  const resolvedTemplateParam1 = templateParam1 || bodyAsTemplateParam;

  const textPayload = {
    messaging_product: "whatsapp",
    to: toE164.replace("+", ""),
    type: "text",
    text: { body },
  };

  const sendMetaPayload = async (payload) => {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const raw = await res.text().catch(() => "");
    let parsed = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = null;
    }

    return { ok: res.ok, status: res.status, raw, parsed };
  };

  const sendTemplatePayload = async () => {
    if (!templateName) return null;

    const templatePayload = {
      messaging_product: "whatsapp",
      to: toE164.replace("+", ""),
      type: "template",
      template: {
        name: templateName,
        language: { code: templateLanguage },
      },
    };

    if (resolvedTemplateParam1) {
      templatePayload.template.components = [
        {
          type: "body",
          parameters: [{ type: "text", text: resolvedTemplateParam1 }],
        },
      ];
    }

    return sendMetaPayload(templatePayload);
  };

  if (textOnly) {
    const textOnlyResult = await sendMetaPayload(textPayload);
    if (textOnlyResult.ok) {
      return {
        ...(textOnlyResult.parsed || {}),
        usedTemplate: false,
        textOnly: true,
      };
    }
    throw buildMetaSendError(textOnlyResult, "text_only");
  }

  const sendTemplateThenDetails = async (stageLabel) => {
    const templateResult = await sendTemplatePayload();
    if (!templateResult?.ok) {
      return { ok: false, templateResult };
    }

    const templateParsed = templateResult.parsed || {};
    const trimmedBody = String(body || "").trim();
    if (!trimmedBody) {
      return {
        ok: true,
        response: {
          ...templateParsed,
          usedTemplate: true,
          templateName,
          detailMessageSent: false,
          detailSendReason: "empty_body",
        },
      };
    }

    const detailResult = await sendMetaPayload(textPayload);
    if (detailResult.ok) {
      return {
        ok: true,
        response: {
          ...(detailResult.parsed || {}),
          usedTemplate: true,
          templateName,
          templateMessageId: templateParsed?.messages?.[0]?.id || null,
          detailMessageSent: true,
        },
      };
    }

    return {
      ok: true,
      response: {
        ...templateParsed,
        usedTemplate: true,
        templateName,
        detailMessageSent: false,
        detailSendReason: "detail_text_blocked",
        detailError: extractMetaErrorDetails(detailResult?.parsed),
        detailErrorStatus: detailResult?.status ?? null,
        detailErrorStage: stageLabel || "template_followup_text",
      },
    };
  };

  if (preferTemplateFirst && templateName) {
    const templateFirst = await sendTemplateThenDetails("template_first");
    if (templateFirst.ok) {
      return templateFirst.response;
    }
  }

  const textResult = await sendMetaPayload(textPayload);
  if (textResult.ok) {
    return textResult.parsed || {};
  }

  if (templateName) {
    const templateFallback = await sendTemplateThenDetails(`template:${templateName}`);
    if (templateFallback.ok) {
      return templateFallback.response;
    }

    const templateResult = templateFallback.templateResult;

    const templateError = buildMetaSendError(templateResult, `template:${templateName}`);
    const textError = extractMetaErrorDetails(textResult?.parsed);
    if (textError) {
      templateError.metaPreviousError = textError;
    }
    throw templateError;
  }

  throw buildMetaSendError(textResult, "text");
}

/**
 * Sends a WhatsApp notification for an enquiry.
 *
 * This is intentionally optional: if credentials are not configured, it will no-op.
 *
 * Env options:
 * - WHATSAPP_PROVIDER=twilio|meta
 * - WHATSAPP_NOTIFY_TO=9336254564 (or +919336254564)
 *
 * Twilio:
 * - TWILIO_ACCOUNT_SID
 * - TWILIO_AUTH_TOKEN
 * - TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
 *
 * Meta Cloud API:
 * - META_WA_ACCESS_TOKEN
 * - META_WA_PHONE_NUMBER_ID
 */
export async function notifyEnquiryOnWhatsApp(enquiry) {
  const requestedProvider = firstNonEmptyEnv("WHATSAPP_PROVIDER").toLowerCase();

  const canonicalProvider =
    requestedProvider === "meta" ||
    requestedProvider === "facebook" ||
    requestedProvider === "fb" ||
    requestedProvider === "cloud" ||
    requestedProvider === "whatsapp-cloud" ||
    requestedProvider === "whatsappcloud"
      ? "meta"
      : requestedProvider === "twilio" || requestedProvider === "twillio"
        ? "twilio"
        : "";

  const hasTwilio = Boolean(
    firstNonEmptyEnv("TWILIO_ACCOUNT_SID", "TWILIO_SID") &&
      firstNonEmptyEnv("TWILIO_AUTH_TOKEN", "TWILIO_TOKEN") &&
      firstNonEmptyEnv("TWILIO_WHATSAPP_FROM", "TWILIO_FROM_WHATSAPP", "WHATSAPP_FROM")
  );
  const hasMeta = Boolean(
    firstNonEmptyEnv(
      "META_WA_ACCESS_TOKEN",
      "WHATSAPP_CLOUD_API_TOKEN",
      "META_ACCESS_TOKEN",
      "WHATSAPP_PERMANENT_TOKEN",
      "WHATSAPP_TOKEN",
      "FB_WHATSAPP_TOKEN"
    ) &&
      firstNonEmptyEnv(
        "META_WA_PHONE_NUMBER_ID",
        "WHATSAPP_PHONE_NUMBER_ID",
        "META_PHONE_NUMBER_ID",
        "WHATSAPP_BUSINESS_PHONE_NUMBER_ID",
        "FB_WHATSAPP_PHONE_NUMBER_ID"
      )
  );

  const provider = canonicalProvider || (hasMeta ? "meta" : hasTwilio ? "twilio" : "");
  if (!provider) {
    return { skipped: true, reason: "No WhatsApp provider configured" };
  }

  const toRaw =
    firstNonEmptyEnv(
      "WHATSAPP_NOTIFY_TO",
      "WHATSAPP_TO",
      "OWNER_WHATSAPP",
      "ADMIN_WHATSAPP_NUMBER",
      "META_WA_NOTIFY_TO",
      "WHATSAPP_RECIPIENT"
    ) || "9336254564";
  const toE164 = normalizePhoneToE164India(toRaw);
  if (!toE164) return { skipped: true, reason: "Invalid WHATSAPP_NOTIFY_TO" };

  const body = buildEnquiryWhatsAppText(enquiry);
  const forceTextOnlyByEnv = ["1", "true", "yes", "on"].includes(
    String(firstNonEmptyEnv("WHATSAPP_TEXT_ONLY", "META_WA_TEXT_ONLY") || "")
      .trim()
      .toLowerCase()
  );
  const sourceUrl = String(enquiry?.sourceUrl || "").trim().toLowerCase();
  const isMarriageStep1 =
    sourceUrl.includes("#consultation-full-name") ||
    sourceUrl.includes("offer=home_offer_marriage_timing") ||
    String(enquiry?.drop || "").toLowerCase().includes("marriage reading intake");
  const textOnly = forceTextOnlyByEnv || isMarriageStep1;

  const trySend = async (candidate) => {
    if (candidate === "twilio") {
      const twilioResponse = await sendViaTwilio({ toE164, body });
      return {
        sent: true,
        provider: "twilio",
        to: toE164,
        providerMessageId: twilioResponse?.sid || null,
      };
    }
    if (candidate === "meta") {
      const metaResponse = await sendViaMeta({ toE164, body, textOnly });
      return {
        sent: true,
        provider: "meta",
        to: toE164,
        providerMessageId: metaResponse?.messages?.[0]?.id || null,
        usedTemplate: Boolean(metaResponse?.usedTemplate),
        templateName: metaResponse?.templateName || null,
        textOnly: Boolean(metaResponse?.textOnly),
      };
    }
    return { skipped: true, reason: `Unknown provider: ${candidate}` };
  };

  try {
    return await trySend(provider);
  } catch (primaryError) {
    const fallback = provider === "meta" ? (hasTwilio ? "twilio" : "") : hasMeta ? "meta" : "";
    if (!fallback) {
      throw primaryError;
    }

    try {
      const fallbackResult = await trySend(fallback);
      return {
        ...fallbackResult,
        fallbackFrom: provider,
      };
    } catch {
      throw primaryError;
    }
  }

  return { skipped: true, reason: `Unknown provider: ${provider}` };
}
