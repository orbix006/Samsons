export interface TestimonialItem {
  id: string;
  quote: string;
  authorLabel: string;
  instrument: string;
  relationship?: string;
  avatarUrl?: string;
}

/**
 * PLACEHOLDER TESTIMONIALS:
 * These entries are sample placeholder testimonials from the design
 * specification and do NOT represent verified customer reviews.
 * Replace `quote`, `authorLabel`, and `instrument` with genuine student or
 * parent testimonials before launch.
 */
export const PLACEHOLDER_TESTIMONIALS: readonly TestimonialItem[] = [
  {
    id: "testimonial-1",
    quote:
      "I was nervous to start guitar at 30. My mentor made every class feel easy and fun. Six months later I played on stage.",
    authorLabel: "Student name",
    instrument: "Guitar",
  },
  {
    id: "testimonial-2",
    quote:
      "My daughter loves her piano classes. Her confidence has grown so much.",
    authorLabel: "Parent name",
    instrument: "Piano",
  },
  {
    id: "testimonial-3",
    quote:
      "Online vocal classes felt just like being in the studio. The feedback is detailed and kind.",
    authorLabel: "Student name",
    instrument: "Vocals",
  },
] as const;
