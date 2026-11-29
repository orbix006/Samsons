import type { ClassCardItem } from "@/components/sections/class-card";
import type { StudioRowItem } from "@/components/sections/studio-row";

/**
 * Isolated demonstration / mockup showcase data for **Our Classes** and **Our Studio**.
 *
 * Rendered automatically ONLY when live Supabase tables (`music_classes` or
 * `studio_items`) have no active records configured. Genuine database content
 * always takes priority and is never overwritten by these sample entries.
 */
export const MOCK_CLASS_ITEMS: readonly ClassCardItem[] = [
  {
    id: "mock-class-piano",
    name: "Classical & Contemporary Piano",
    category: "Keyboard & Piano",
    level: "Beginner – Advanced",
    duration: "45–60 min · Weekly 1-on-1",
    description:
      "Build expressive touch, sight-reading fluency, and balanced hand technique across classical repertoire, modern harmony, and chord-led accompaniment.",
    images: ["/images/classes/class-piano.webp"],
    isMockup: true,
  },
  {
    id: "mock-class-guitar",
    name: "Acoustic & Fingerstyle Guitar",
    category: "Strings & Fretted",
    level: "Beginner – Intermediate",
    duration: "45 min · Flexible Schedule",
    description:
      "Develop clean fretwork, rhythmic strumming, and fingerstyle voicing through structured progressions, acoustic arrangements, and ear-guided songs.",
    images: ["/images/classes/class-guitar.webp"],
    isMockup: true,
  },
  {
    id: "mock-class-vocals",
    name: "Vocal Performance & Breathwork",
    category: "Voice & Stage",
    level: "All Levels",
    duration: "45 min · Private Coaching",
    description:
      "Strengthen pitch accuracy, diaphragmatic breath support, resonance, and relaxed stage presence tailored for contemporary or classical singing.",
    images: ["/images/classes/class-vocals.webp"],
    isMockup: true,
  },
  {
    id: "mock-class-drums",
    name: "Modern Percussion & Drums",
    category: "Rhythm & Groove",
    level: "Beginner – Intermediate",
    duration: "50 min · Studio Kit Practice",
    description:
      "Master internal timing, stick control, limb coordination, and dynamic groove feel on tuned acoustic kits in sound-treated rhythm rooms.",
    images: ["/images/classes/class-drums.webp"],
    isMockup: true,
  },
  {
    id: "mock-class-violin",
    name: "Violin & Bowing Foundations",
    category: "Orchestral Strings",
    level: "Beginner – Graded Track",
    duration: "45–60 min · Guided Practice",
    description:
      "Cultivate pure tone, intonation ear-training, and smooth bow control from your very first open strings to lyrical melodic phrasing.",
    images: ["/images/classes/class-violin.webp"],
    isMockup: true,
  },
  {
    id: "mock-class-ensemble",
    name: "Chamber Ensemble & Musicianship",
    category: "Theory & Group Play",
    level: "Intermediate · Group",
    duration: "60 min · Weekend Sessions",
    description:
      "Bring reading, harmony, and active listening into live collaboration alongside fellow pianists, guitarists, and vocalists.",
    images: ["/images/classes/class-ensemble.webp"],
    isMockup: true,
  },
] as const;

export const MOCK_STUDIO_SPACES: readonly StudioRowItem[] = [
  {
    id: "mock-studio-recital",
    header: "Main Conservatory & Recital Room",
    subheading: "Acoustic Showcase Space · Sample Studio Preview",
    description:
      "A daylight-filled timber recital hall crafted with warm walnut diffusion panels and oak flooring for focused piano study, listening workshops, and intimate performances.",
    thumbnailUrl: "/images/studio/studio-recital-hall.webp",
    facilities: [
      "Concert Grand Piano",
      "Walnut Acoustic Panelling",
      "Intimate Recital Seating",
    ],
    sampleDetail: "Sample Room · Acoustic Tier",
    actionLabel: "Book a Studio Visit",
    actionAnchor: "contact",
    safeLink: null,
    isMockup: true,
  },
  {
    id: "mock-studio-recording",
    header: "Production & Listening Suite",
    subheading: "Tracking & Feedback Booth · Sample Studio Preview",
    description:
      "Acoustic control desk paired with a bright isolated vocal and acoustic booth so students can record progress sessions, hear subtle phrasing nuances, and prepare portfolio tracks.",
    thumbnailUrl: "/images/studio/studio-recording-suite.webp",
    facilities: [
      "Sound-Isolated Booth",
      "Studio Reference Monitors",
      "Condenser Microphones",
    ],
    sampleDetail: "Sample Room · Recording & Review",
    actionLabel: "Request Session Info",
    actionAnchor: "contact",
    safeLink: null,
    isMockup: true,
  },
  {
    id: "mock-studio-ensemble",
    header: "Contemporary Rhythm & Ensemble Room",
    subheading: "Drums & Group Rehearsal · Sample Studio Preview",
    description:
      "Spacious acoustic-treated rehearsal suite stocked with maple drum kits, guitar stands, and vocal monitoring for tight band interplay and rhythm workshops.",
    thumbnailUrl: "/images/studio/studio-ensemble-room.webp",
    facilities: [
      "Maple Acoustic Kit",
      "Ensemble Amp Setup",
      "Acoustic Wall Treatment",
    ],
    sampleDetail: "Sample Room · Group & Percussion",
    actionLabel: "Explore Studio Classes",
    actionAnchor: "classes",
    safeLink: null,
    isMockup: true,
  },
  {
    id: "mock-studio-lounge",
    header: "Practice Suites & Conservatory Lounge",
    subheading: "Solo Preparation & Reading · Sample Studio Preview",
    description:
      "Quiet glass-fronted upright piano rooms lined beside a calm conservatory lounge where learners warm up, review sheet music, or unwind before lessons.",
    thumbnailUrl: "/images/studio/studio-practice-lounge.webp",
    facilities: [
      "Acoustic Upright Pianos",
      "Attenuated Glass Suites",
      "Quiet Reading Lounge",
    ],
    sampleDetail: "Sample Space · Daily Practice",
    actionLabel: "Plan a Trial Visit",
    actionAnchor: "contact",
    safeLink: null,
    isMockup: true,
  },
] as const;

export const MOCK_STUDIO_HIGHLIGHTS = [
  {
    id: "highlight-acoustics",
    label: "Room Craft",
    title: "Tuned Warm Acoustics",
    detail: "Wood slat diffusers and soft navy absorption panels tuned for clear, fatigue-free tone.",
  },
  {
    id: "highlight-instruments",
    label: "Care & Maintenance",
    title: "Performance-Ready Instruments",
    detail: "Sample studio inventory featuring maintained pianos, guitars, and acoustic kits.",
  },
  {
    id: "highlight-comfort",
    label: "Environment",
    title: "Calm Learning Flow",
    detail: "Daylight rooms and welcoming waiting areas built to feel inspiring rather than sterile.",
  },
] as const;