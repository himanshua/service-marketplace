import { Suspense } from "react";
import PageClient from "../PageClient";

export default function AstroHomePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PageClient />
    </Suspense>
  );
}
