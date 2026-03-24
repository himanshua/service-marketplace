import { Suspense } from "react";
import ChatClient from "./ChatClient";

export const metadata = {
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