/** The circular logo as a faint decorative watermark, like the one in the prospectus. */
export default function BrandWatermark({ tone = "light", position = "right", className = "" }: { tone?: "light" | "dark"; position?: "right" | "left" | "top-right" | "bottom-left" | "center"; className?: string }) {
  const src = tone === "dark" ? "/brand/logo-circle-white-green.svg" : "/brand/logo-circle-navy.svg";
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`brand-watermark brand-watermark-${tone} brand-watermark-${position} ${className}`.trim()} src={src} alt="" aria-hidden="true" loading="lazy" decoding="async" />;
}
