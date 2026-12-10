import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollProgress } from "./store";

let lenis: Lenis | null = null;

function readProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollProgress.set(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
}

/**
 * Boots scrolling. With `smooth`, Lenis drives the scroll and GSAP's ticker drives Lenis,
 * so ScrollTrigger and (later) the WebGL scene all read the same frame.
 * Returns a cleanup function.
 */
export function initScroll(smooth: boolean) {
  gsap.registerPlugin(ScrollTrigger);
  // The phone address bar sliding away is not a resize worth re-measuring for.
  ScrollTrigger.config({ ignoreMobileResize: true });

  if (!smooth) {
    window.addEventListener("scroll", readProgress, { passive: true });
    window.addEventListener("resize", readProgress);
    readProgress();
    return () => {
      window.removeEventListener("scroll", readProgress);
      window.removeEventListener("resize", readProgress);
    };
  }

  // Lenis honors CSS scroll-margin-top, so sections' `scroll-mt-16` handles the nav offset.
  const instance = new Lenis({
    autoRaf: false,
    anchors: true,
  });
  lenis = instance;

  const onScroll = () => {
    ScrollTrigger.update();
    readProgress();
  };
  const tick = (time: number) => instance.raf(time * 1000);

  instance.on("scroll", onScroll);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  window.addEventListener("resize", readProgress);
  readProgress();

  return () => {
    gsap.ticker.remove(tick);
    window.removeEventListener("resize", readProgress);
    instance.destroy();
    if (lenis === instance) lenis = null;
  };
}

/** Scroll to a selector or absolute Y position, through Lenis when it's running. */
export function scrollToTarget(target: string | number, immediate = false) {
  if (lenis) {
    lenis.scrollTo(target, { immediate });
    return;
  }

  const behavior: ScrollBehavior = immediate ? "instant" : "smooth";
  if (typeof target === "number") window.scrollTo({ top: target, behavior });
  else document.querySelector(target)?.scrollIntoView({ behavior, block: "start" });
}

export function maxScroll() {
  return document.documentElement.scrollHeight - window.innerHeight;
}

export function refreshScroll() {
  ScrollTrigger.refresh();
  lenis?.resize();
  readProgress();
}
