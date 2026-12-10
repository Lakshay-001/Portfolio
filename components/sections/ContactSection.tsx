import { contacts } from "@/data/site";
import { ContactStage } from "./ContactStage";

export function ContactSection({ as: Heading = "h2" }: { as?: "h1" | "h2" }) {
  const email = contacts.find((c) => c.label === "Email") ?? contacts[0];

  return (
    <section
      id="contact"
      className="relative flex min-h-[100svh] scroll-mt-0 flex-col overflow-hidden px-4 pb-6 pt-24 sm:px-6"
    >
      <ContactStage sourceId="contact" />

      <p className="caps flex items-center gap-2 text-sm">
        <span
          className="rec-dot size-2 rounded-full bg-rec"
          aria-hidden="true"
        />
        Contact
      </p>

      <Heading className="display mt-6 text-[clamp(4.5rem,17vw,17rem)]">
        Got footage?
        <br />
        <span className="italic">Or a spec?</span>
      </Heading>

      <div className="relative z-20 mt-[38svh] flex justify-end sm:mt-auto sm:pt-16">
        <a
          href={email.href}
          className="caps group inline-flex items-baseline gap-3 border-b-2 border-ink pb-1 text-[clamp(1.25rem,2.8vw,2.5rem)] transition-colors hover:border-rec hover:text-rec"
        >
          <span aria-hidden="true">↗</span>
          {email.value}
        </a>
      </div>

      <div className="relative z-20 mt-16 flex items-end justify-between gap-4 border-t border-ink pt-4">
        {contacts.map((contact) => (
          <a
            key={contact.label}
            href={contact.href}
            target={contact.href.startsWith("http") ? "_blank" : undefined}
            rel={contact.href.startsWith("http") ? "noreferrer" : undefined}
            className="caps text-sm transition-opacity hover:opacity-50"
          >
            {contact.label}
            <span className="mono mt-1 hidden text-ink-dim sm:block">
              {contact.note}
            </span>
          </a>
        ))}
      </div>

      <div className="mt-6 flex justify-between pb-10">
        <p className="mono text-ink-faint">
          © {new Date().getFullYear()} Legendarium
        </p>
        <p className="mono text-ink-faint">End of sequence</p>
      </div>
    </section>
  );
}
