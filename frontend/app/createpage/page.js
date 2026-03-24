import CreatePageClient from "./CreatePageClient";

export const metadata = {
  title: "Create Page | AheadTerra",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/createpage",
  },
};

export default function CreatePage() {
  return <CreatePageClient />;
}