/**
 * The circular logo as a faint decorative watermark, like the one in the prospectus.
 *
 * tone="light" sits on page sections, which are light in light mode and dark in dark mode,
 * so it carries both versions of the logo and the stylesheet shows the one that suits the theme:
 * the navy logo in light mode, the white-and-green logo in dark mode.
 * tone="dark" sits on navy panels that stay navy in both modes, so it is always white-and-green.
 */
export default function BrandWatermark({ tone = "light", position = "right", className = "" }: { tone?: "light" | "dark"; position?: "right" | "left" | "top-right" | "bottom-left" | "center"; className?: string }) {
  const base = `brand-watermark brand-watermark-${tone} brand-watermark-${position} ${className}`.trim();
  if (tone === "dark") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={base} src="/brand/logo-circle-white-green.svg" alt="" aria-hidden="true" loading="lazy" decoding="async" />;
  }
  return <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={`${base} watermark-for-light`} src="/brand/logo-circle-navy.svg" alt="" aria-hidden="true" loading="lazy" decoding="async" />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={`${base} watermark-for-dark`} src="/brand/logo-circle-white-green.svg" alt="" aria-hidden="true" loading="lazy" decoding="async" />
  </>;
}
