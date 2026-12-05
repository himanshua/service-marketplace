"use client";
import { useEffect } from "react";
import { SessionProvider } from "next-auth/react";
import { installPublicSubmissionFetchProtection } from "./lib/turnstileSubmission";

export default function ClientProvider({ children }) {
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && typeof document !== "undefined") {
        installPublicSubmissionFetchProtection();
      }
    } catch (_providerError) {
      // Keep normal Next.js rendering usable if Turnstile interception is unavailable.
    }
  }, []);

  return <SessionProvider>{children}</SessionProvider>;
}