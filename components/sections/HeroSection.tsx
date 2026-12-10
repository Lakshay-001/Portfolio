import { HeroStage } from "@/components/hero/HeroStage";

/*
  Poster layout, kept quiet: one headline, the 3D still life, a single line of copy at the foot.
*/
export function HeroSection() {
  return (
    <section
      id="hero"
      className="relative h-[100svh] min-h-[560px] overflow-hidden"
    >
      <h1 className="display relative z-0 whitespace-nowrap pt-20 text-center text-[11.5vw] sm:pt-16">
        Hi, I&apos;m Lakshay
      </h1>

      <div className="absolute inset-0 z-10">
        <HeroStage sourceId="hero" />
      </div>

      <div className="pointer-events-none absolute inset-x-4 bottom-6 z-20 flex items-end justify-between gap-6 sm:inset-x-6">
        <p className="caps max-w-[34ch] text-[clamp(0.9rem,1.2vw,1.1rem)] leading-[1.1]">
          Edits that hold attention.
          <br />
          Software that holds up.
        </p>
        <p className="mono hidden text-right text-ink-dim sm:block">
          Video editor · Full-stack engineer
          <br />
          Scroll ↓
        </p>
      </div>
    </section>
  );
}
