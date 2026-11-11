/** wa.me wants the number in international format with digits only. */
export function whatsappHref(number: string, message?: string) {
  let digits = number.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `254${digits.slice(1)}`;
  if (!digits) return "";
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function safeBookingUrl(url: string | null | undefined) {
  const value = (url ?? "").trim();
  return value.startsWith("https://") ? value : "";
}
