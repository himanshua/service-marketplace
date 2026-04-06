import { redirect } from "next/navigation";

export default function PaypalPaymentRedirectPage() {
  redirect("https://paypal.me/himanshutiwari?locale.x=en_GB&country.x=IN");
}
