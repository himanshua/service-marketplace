import CreateServiceClient from "./CreateServiceClient";

export const metadata = {
  title: "Create Service | AheadTerra",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/services/create",
  },
};

export default function CreateServicePage() {
  return <CreateServiceClient />;
}