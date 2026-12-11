import { notFound } from "next/navigation";
import { Eyebrow, SectionHeading } from "@/components/ui";
import { DevKitShowcase } from "@/app/dev-kit/_components/dev-kit-showcase";

const PALETTE_SWATCHES = [
  { name: "Cream", hex: "#FAF6EE", token: "bg-cream", lightText: false },
  { name: "Beige", hex: "#F0E8D8", token: "bg-beige", lightText: false },
  { name: "Sand", hex: "#E2D5BC", token: "bg-sand", lightText: false },
  { name: "Navy", hex: "#14213D", token: "bg-navy", lightText: true },
  { name: "Deep Navy", hex: "#0C1629", token: "bg-deep-navy", lightText: true },
  { name: "Brown", hex: "#6B4A32", token: "bg-brown", lightText: true },
  { name: "Dark Brown", hex: "#3B2A1E", token: "bg-dark-brown", lightText: true },
  { name: "Tan", hex: "#B08968", token: "bg-tan", lightText: false },
  { name: "Error", hex: "#A33A3A", token: "bg-error", lightText: true },
  { name: "Success", hex: "#3E6B4F", token: "bg-success", lightText: true },
] as const;

export default function DevKitPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main className="py-14 sm:py-20">
      <div className="container-academy space-y-16">
        <header className="border-b border-sand pb-10">
          <SectionHeading
            as="h1"
            eyebrow="Design System"
            title="Music Academy UI Kit"
            description="Reference showcase for brand colors, Cormorant Garamond & Inter typography, layout rules, and reusable UI primitives."
          />
        </header>

        {/* Color Palette */}
        <section className="space-y-6">
          <SectionHeading
            eyebrow="Palette"
            title="Brand & Semantic Colors"
            description="Warm parchment neutrals paired with deep conservatory navy and natural wood accents."
            as="h2"
          />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {PALETTE_SWATCHES.map((swatch) => (
              <div
                key={swatch.name}
                className="overflow-hidden rounded-[14px] border border-sand bg-surface-elevated shadow-soft"
              >
                <div
                  className={`flex h-24 items-end p-3 ${swatch.token} ${
                    swatch.lightText ? "text-cream" : "text-deep-navy"
                  }`}
                >
                  <span className="font-mono text-xs font-medium tracking-wide">
                    {swatch.hex}
                  </span>
                </div>
                <div className="px-3.5 py-2.5">
                  <p className="text-sm font-medium text-deep-navy">
                    {swatch.name}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Typography & Headings */}
        <section className="surface-card p-6 sm:p-8 space-y-8">
          <SectionHeading
            eyebrow="Typography"
            title="Cormorant Garamond & Inter"
            description="Expressive serif headings paired with crisp, legible body typography."
            as="h2"
          />

          <div className="grid gap-8 border-t border-sand pt-8 lg:grid-cols-2">
            <div className="space-y-4">
              <Eyebrow>Heading Scale</Eyebrow>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold">
                Display Heading (H1)
              </h1>
              <h2 className="font-serif text-3xl font-semibold">
                Section Heading (H2)
              </h2>
              <h3 className="font-serif text-2xl font-medium">
                Subsection Heading (H3)
              </h3>
              <p className="font-serif text-xl italic text-brown">
                Cormorant Garamond Italic Accent
              </p>
            </div>

            <div className="space-y-5">
              <SectionHeading
                align="center"
                eyebrow="Centered Composition"
                title="Private Conservatory Instruction"
                description="Max container width 1280px with 24px mobile padding and 64px desktop padding."
                as="h3"
              />
              <div className="rounded-[14px] border border-sand bg-beige/50 p-4 text-xs text-muted">
                <p>
                  <strong className="text-deep-navy">Radii:</strong> Cards 14px ·
                  Buttons 999px · Inputs 10px
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Components */}
        <DevKitShowcase />
      </div>
    </main>
  );
}
