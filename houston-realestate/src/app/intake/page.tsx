import { pageMeta } from "@/lib/seo";
import { PageHero, Section } from "@/components/Sections";
import { RentalIntake } from "@/components/RentalIntake";

export const metadata = {
  ...pageMeta({
    title: "Rental Intake",
    description: "A 2-minute rental intake so I can find homes that fit and will approve you. Not an application.",
    path: "/intake",
  }),
  // Sent to clients by link; no need for it to show up in search.
  robots: { index: false, follow: true },
};

export default function IntakePage() {
  return (
    <>
      <PageHero
        eyebrow="Renting a home"
        title="Rental intake"
        intro="Two minutes now saves us a 20-minute phone call. This is not an application. It tells me how to work your file."
      />
      <Section tone="sand">
        <RentalIntake />
      </Section>
    </>
  );
}
