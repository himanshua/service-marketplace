import { redirect } from "next/navigation";

function toSearchParamsString(searchParams) {
  const params = new URLSearchParams();

  Object.entries(searchParams || {}).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item != null) {
          params.append(key, String(item));
        }
      });
      return;
    }

    if (value != null) {
      params.set(key, String(value));
    }
  });

  const query = params.toString();
  return query ? `?${query}` : "";
}

export default function PayEntryPage({ searchParams }) {
  const query = toSearchParamsString(searchParams);
  redirect(`/pay/checkout${query}`);
}
