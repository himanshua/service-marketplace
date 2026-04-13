import { Suspense } from "react";
import ChatClient from "./ChatClient";

const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Chat | AheadTerra",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/chat",
  },
};

export default function ChatPage() {
  return (
    <Suspense fallback={<main style={{ padding: 20 }}>Loading…</main>}>
      <ChatClient />
    </Suspense>
  );
}