import { ContactSection } from "@/components/sections/ContactSection";
import { EditBay } from "@/components/sections/EditBay";
import { HeroSection } from "@/components/sections/HeroSection";
import { IntroSection } from "@/components/sections/IntroSection";
import { EditPlayer } from "@/components/cards/EditPlayer";
import { ReelSection } from "@/components/sections/ReelSection";
import { WorkSection } from "@/components/sections/WorkSection";

export default function Home() {
  return (
    <>
      <HeroSection />
      <EditBay>
        <IntroSection />
        <ReelSection />
      </EditBay>
      <WorkSection />
      <ContactSection />
      <EditPlayer />
    </>
  );
}
