import { NextResponse } from "next/server";

const DEFAULT_ENDPOINT = "https://postman-echo.com/post";

function sanitizeCustomer(customer) {
  return {
    customerId: String(customer?.customerId || "").trim(),
    customerName: String(customer?.customerName || "").trim(),
    email: String(customer?.email || "").trim(),
    phone: String(customer?.phone || "").trim(),
    whatsappLink: String(customer?.whatsappLink || "").trim(),
    socialLink: String(customer?.socialLink || "").trim(),
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const incoming = Array.isArray(body?.customers) ? body.customers : [];
    const message = String(body?.message || "Hi from AheadTerra. This is a demo outreach message.").trim();

    const customers = incoming.slice(0, 2).map(sanitizeCustomer).filter((c) => c.email || c.phone || c.socialLink);

    if (customers.length === 0) {
      return NextResponse.json(
        { error: "No contactable customers found in payload." },
        { status: 400 }
      );
    }

    const endpoint = process.env.OUTREACH_DEMO_ENDPOINT || DEFAULT_ENDPOINT;
    const results = [];

    for (const customer of customers) {
      const payload = {
        mode: "demo",
        customerId: customer.customerId,
        customerName: customer.customerName,
        channel: customer.email ? "email" : customer.phone ? "whatsapp" : "social",
        email: customer.email,
        phone: customer.phone,
        whatsappLink: customer.whatsappLink,
        socialLink: customer.socialLink,
        message,
      };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });

      results.push({
        customerId: customer.customerId,
        status: response.status,
        ok: response.ok,
      });
    }

    return NextResponse.json({
      endpoint,
      sent: results.length,
      results,
      note: "Demo only. Send real campaigns only to consented contacts.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || "Demo send failed." },
      { status: 500 }
    );
  }
}
