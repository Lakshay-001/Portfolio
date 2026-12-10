import type { Metadata } from "next";
import Link from "next/link";

// /work/ was the old gallery route. Static export can't do server redirects,
// so this page forwards old links to the V1 track on the home page.
export const metadata: Metadata = {
  title: "Work — Legendarium",
  robots: { index: false },
};

export default function WorkRedirect() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-32 sm:px-6">
      <meta httpEquiv="refresh" content="0; url=/#work" />
      <p className="mono">
        Moved — <Link href="/#work" className="text-ink underline">go to the work</Link>
      </p>
    </div>
  );
}
