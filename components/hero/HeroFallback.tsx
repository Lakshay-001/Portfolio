/**
 * 2D stand-in for the 3D hero: shown for reduced motion / no WebGL,
 * and as the first paint until the WebGL scene is ready.
 */
export function HeroFallback() {
  return (
    <div className="relative h-full w-full" aria-hidden="true">
      {/* clapperboard */}
      <div className="absolute left-1/2 top-1/2 w-[min(38vw,360px)] -translate-x-[42%] -translate-y-1/2">
        <svg
          viewBox="0 0 320 250"
          className="float-y block w-full drop-shadow-[0_30px_30px_rgba(40,32,20,0.22)]"
          style={{ "--r": "-5deg" } as React.CSSProperties}
        >
          <defs>
            <pattern
              id="stripes"
              width="40"
              height="34"
              patternUnits="userSpaceOnUse"
              patternTransform="skewX(-35)"
            >
              <rect width="40" height="34" fill="#f1eee8" />
              <rect width="20" height="34" fill="#121110" />
            </pattern>
            <pattern
              id="stripes-r"
              width="40"
              height="34"
              patternUnits="userSpaceOnUse"
              patternTransform="skewX(35)"
            >
              <rect width="40" height="34" fill="#f1eee8" />
              <rect width="20" height="34" fill="#121110" />
            </pattern>
          </defs>
          <g transform="rotate(-14 10 52)">
            <rect
              x="8"
              y="18"
              width="304"
              height="32"
              rx="4"
              fill="url(#stripes-r)"
              stroke="#121110"
              strokeWidth="4"
            />
          </g>
          <rect
            x="8"
            y="54"
            width="304"
            height="32"
            rx="4"
            fill="url(#stripes)"
            stroke="#121110"
            strokeWidth="4"
          />
          <rect x="8" y="88" width="304" height="154" rx="6" fill="#181716" />
          <g fill="none" stroke="rgba(238,234,226,0.4)" strokeWidth="1.5">
            <line x1="8" y1="150" x2="312" y2="150" />
            <line x1="8" y1="196" x2="312" y2="196" />
            <line x1="110" y1="150" x2="110" y2="196" />
            <line x1="212" y1="150" x2="212" y2="196" />
          </g>
          <g
            fill="rgba(238,234,226,0.92)"
            fontFamily="var(--font-archivo)"
            fontWeight="900"
            style={{ fontStretch: "62%" }}
          >
            <text x="20" y="140" fontSize="46">
              LEGENDARIUM
            </text>
            <text x="20" y="190" fontSize="30">
              01
            </text>
            <text x="122" y="190" fontSize="30">
              ∞
            </text>
            <text x="224" y="190" fontSize="30">
              A
            </text>
            <text x="20" y="232" fontSize="26">
              LAKSHAY
            </text>
          </g>
          <circle cx="14" cy="52" r="5" fill="#8c8780" />
        </svg>
      </div>

      {/* keycaps */}
      <Cap
        className="left-[12%] top-[24%] bg-rec text-paper"
        r="-12deg"
        delay="0s"
      >
        <span className="size-3.5 rounded-full bg-paper" />
      </Cap>
      <Cap
        className="right-[10%] top-[20%] bg-ink text-paper"
        r="10deg"
        delay="-1.5s"
      >
        ▶
      </Cap>
      <Cap
        className="bottom-[26%] right-[13%] bg-paper-2 text-ink"
        r="-8deg"
        delay="-3s"
      >
        <span className="font-mono text-lg">&lt;/&gt;</span>
      </Cap>
    </div>
  );
}

function Cap({
  className,
  r,
  delay,
  children,
}: {
  className: string;
  r: string;
  delay: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`float-y absolute grid size-14 place-items-center rounded-[14px] text-xl shadow-[inset_0_-6px_0_rgba(0,0,0,0.18),0_18px_24px_-8px_rgba(40,32,20,0.35)] sm:size-[4.5rem] ${className}`}
      style={{ "--r": r, animationDelay: delay } as React.CSSProperties}
    >
      {children}
    </span>
  );
}
