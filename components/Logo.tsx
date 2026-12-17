import {
  LOGO_BLUE,
  LOGO_GREEN,
  LOGO_NAME,
  LOGO_PADS,
  LOGO_RED,
  LOGO_TAG,
  LOGO_TRACE,
  LOGO_VIEWBOX as V,
} from "@/lib/logo";

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`}
      role="img"
      aria-label="Barragán Integrador"
    >
      <path d={LOGO_TRACE} fill="none" stroke={LOGO_GREEN} strokeWidth="24" />
      {LOGO_PADS.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="19" fill="#fff" stroke={LOGO_GREEN} strokeWidth="14" />
      ))}
      <path d={LOGO_NAME} fill={LOGO_RED} />
      <path d={LOGO_TAG} fill={LOGO_BLUE} />
    </svg>
  );
}
