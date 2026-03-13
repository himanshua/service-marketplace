import { redirect } from "next/navigation";

export const metadata = {
  title: "Nebula Horoscope — Astrobhai (Himanshu Tiwari) | AheadTerra",
  description: "Former Nebula psychic Astrobhai is now on AheadTerra. Start a chat with Himanshu Tiwari.",
  alternates: {
    canonical: "/astrobhai",
  },
};

export default function NebulaHoroscopeAliasPage() {
  redirect("/astrobhai");
}
