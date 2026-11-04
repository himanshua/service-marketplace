"use client";
import { useEffect } from "react";
import { SessionProvider } from "next-auth/react";
import { installPublicSubmissionFetchProtection } from "./lib/turnstileSubmission";

export default function ClientProvider({ children }) {
  useEffect(() => {
    installPublicSubmissionFetchProtection();
  }, []);

  return <SessionProvider>{children}</SessionProvider>;
}