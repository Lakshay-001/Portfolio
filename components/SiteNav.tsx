import Link from "next/link";
import { navItems } from "@/data/site";

/** Minimal top bar. Not fixed: it scrolls away so the type owns the page. */
export function SiteNav() {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="flex h-14 items-center justify-between px-4 sm:px-6">
        <Link href="/" className="caps text-sm tracking-[0.02em]" aria-label="Legendarium home">
          Legendarium
        </Link>
        <nav aria-label="Main navigation">
          <ul className="flex items-center gap-5 sm:gap-7">
            {navItems.map((item) => (
              <li key={item.href} className={item.label === "Contact" ? "" : "hidden sm:block"}>
                <Link href={item.href} className="caps text-sm transition-opacity hover:opacity-50">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
