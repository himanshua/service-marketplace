import CustomerOutreachClient from "./CustomerOutreachClient";

export const metadata = {
  title: "Customer Outreach Tool",
  description: "Upload or paste customer export data to extract available contact channels and run a 2-customer demo send.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CustomerOutreachPage() {
  return <CustomerOutreachClient />;
}
