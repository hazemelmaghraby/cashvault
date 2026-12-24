import { useLayoutEffect, useRef } from "react";

import { animatePageIn } from "../../../../utils/animations";

import Navbar from "../../Pages/Navbar";
import Hero from "../../Pages/Hero";
import DashboardPreview from "../../Pages/DashboardPreview";
// import PlatformBenefits from "./PlatformBenefits";
import FeaturesSection from "../../Pages/FeaturesSection";
import PlatformsSection from "../../Pages/PlatformsSection";
import FinalCTA from "../../Pages/FinalCTA";
import Footer from "../../Pages/Footer";

import type { WebDevice, WebPlatform } from "../../platform/platformTypes";

interface WebLandingProps {
  device: WebDevice | null;
  platform: WebPlatform | null;
}

const WebLanding = ({ device, platform }: WebLandingProps) => {
  const pageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!pageRef.current) return;

    animatePageIn(pageRef.current);
  }, []);

  const isMobile = device === "mobile";

  return (
    <div
      ref={pageRef}
      className="min-h-screen overflow-hidden bg-[var(--background)] text-[var(--text-primary)]"
    >
      <Navbar device={device} />

      <main>
        <Hero device={device} platform={platform} />

         {!isMobile && <DashboardPreview />}

        <FeaturesSection />

        <PlatformsSection />

        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
};

export default WebLanding;