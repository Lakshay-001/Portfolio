import { type Brand, brands, INSTAGRAM_GRADIENT } from "@/data/brands";

/** A social logo on its own brand-coloured tile. */
export function BrandIcon({
  brand,
  className = "size-10",
}: {
  brand: Brand;
  className?: string;
}) {
  const { color, mark, path } = brands[brand];
  const background =
    brand === "instagram"
      ? `linear-gradient(45deg, ${INSTAGRAM_GRADIENT.map(([at, c]) => `${c} ${at * 100}%`).join(", ")})`
      : color;
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-[26%] ${className}`}
      style={{ background }}
    >
      <svg viewBox="0 0 24 24" fill={mark} fillRule="evenodd" className="size-[58%]">
        <path d={path} />
      </svg>
    </span>
  );
}
