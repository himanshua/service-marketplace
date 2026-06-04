import { NextResponse } from "next/server";

// In-memory mode store (in production, use database or environment-based approach)
let currentMode = process.env.NEXT_PUBLIC_PAYPAL_MODE || "live";

export async function GET(request) {
  try {
    return NextResponse.json({
      ok: true,
      mode: currentMode.toLowerCase(),
      configPath: currentMode === "sandbox" ? ".env.local (sandbox)" : ".env.local (live)",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to get mode" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { mode } = body;

    if (!mode || !["sandbox", "live"].includes(mode.toLowerCase())) {
      return NextResponse.json(
        { error: "Invalid mode. Use 'sandbox' or 'live'." },
        { status: 400 }
      );
    }

    currentMode = mode.toLowerCase();

    // In a real scenario, you would:
    // 1. Update environment variables on Vercel
    // 2. Trigger a redeployment
    // 3. Or use a config file that the app reads

    return NextResponse.json({
      ok: true,
      message: `Mode switched to ${currentMode}`,
      mode: currentMode,
      nextSteps: "Hard refresh browser (Ctrl+F5) to load new PayPal credentials",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to switch mode" },
      { status: 500 }
    );
  }
}
