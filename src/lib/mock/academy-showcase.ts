import type { ClassCardItem } from "@/components/sections/class-card";

/**
 * Default academy class offerings displayed when live Supabase `music_classes`
 * records have not yet been customized in the Admin Panel.
 * Active Supabase `music_classes` rows always take priority when present.
 */
export const DEFAULT_CLASS_OFFERINGS: readonly ClassCardItem[] = [
  {
    id: "class-piano-keyboard",
    name: "Piano & Keyboard",
    category: "Keys & Melody",
    description:
      "Develop musical understanding, coordination and the ability to bring melodies to life. Explore musical fundamentals, techniques and expression.",
    images: ["/images/classes/class-piano.webp"],
  },
  {
    id: "class-guitar",
    name: "Guitar",
    category: "Strings & Chords",
    description:
      "Explore chords, strumming, fingerstyle and the art of creating music through strings. Develop your skills from the fundamentals to more advanced techniques.",
    images: ["/images/academy/class-guitar.webp"],
    imageObjectPosition: "50% 50%",
  },
  {
    id: "class-drums",
    name: "Drums",
    category: "Rhythm & Percussion",
    description:
      "Discover rhythm, timing, coordination and the energy of percussion. Build confidence and develop your sense of rhythm.",
    images: ["/images/academy/class-drums.webp"],
    imageObjectPosition: "50% 50%",
  },
  {
    id: "class-ukulele",
    name: "Ukulele",
    category: "Strings & Songcraft",
    description:
      "Learn an approachable instrument and explore melodies, chords and rhythm. A creative starting point for music enthusiasts.",
    images: ["/images/academy/class-ukulele.webp"],
    imageObjectPosition: "50% 50%",
  },
  {
    id: "class-online-coaching",
    name: "Online Music Coaching",
    category: "Remote Learning",
    duration: "Live Online Sessions",
    description:
      "Continue your musical journey with lessons designed for remote learning. Learn and develop your musical abilities from wherever you are.",
    images: ["/images/academy/class-online-coaching.webp"],
    imageObjectPosition: "50% 50%",
  },
] as const;

/**
 * Backward-compatible alias retained for existing imports.
 */
export const MOCK_CLASS_ITEMS: readonly ClassCardItem[] = DEFAULT_CLASS_OFFERINGS;