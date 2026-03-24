import SignupClient from "./SignupClient";

export const metadata = {
  title: "Sign Up | AheadTerra",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/signup",
  },
};

export default function SignupPage() {
  return <SignupClient />;
}