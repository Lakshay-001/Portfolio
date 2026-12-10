import type { Metadata } from "next";
import { ContactSection } from "@/components/sections/ContactSection";

export const metadata: Metadata = {
  title: "Contact — Legendarium",
};

export default function ContactPage() {
  return (
    <div>
      <ContactSection as="h1" />
    </div>
  );
}
