export type Experience = {
  slug: string;
  title: string;
  category: string;
  place?: string;
  date?: string;
  role: string;
  attribution: string;
  description: string;
  responsibilities: string[];
  verifiedOutcomes?: string[];
};

export const experiences: Experience[] = [
  {
    slug: "generation-mental-health-conference",
    title: "Generation Mental Health Conference",
    category: "Youth & Community Events",
    role: "Conference Chair",
    attribution: "Founder experience",
    description: "Bridging Voices, Building Futures: Youth Innovation in Mental Health.",
    responsibilities: ["Conference leadership", "Programme coordination", "Stakeholder engagement", "International convening"],
    verifiedOutcomes: ["300+ participants", "25+ countries", "20+ volunteers", "10+ international organisations"],
  },
  {
    slug: "africa-childcare-forum-2026",
    title: "Africa Childcare Forum 2026",
    category: "Policy & Institutional Convenings",
    place: "Mombasa, Kenya",
    date: "13–15 October 2026",
    role: "Event Social Media Lead",
    attribution: "Founder experience",
    description: "International conference and institutional convening.",
    responsibilities: ["Event communications", "Social media planning", "Content coordination", "Campaign planning", "Live event communications", "Digital audience engagement"],
  },
  {
    slug: "tedx-riara-university",
    title: "TEDxRiaraUniversity",
    category: "Conferences & Summits",
    role: "Organiser and TEDx licencee (previous individual experience)",
    attribution: "Founder experience",
    description: "An ideas event demonstrating experience with event planning and speaker coordination.",
    responsibilities: ["Event concept development", "Speaker coordination", "Programme planning", "Event organisation", "Event-related digital systems"],
  },
  {
    slug: "gor-mahia-book-launch",
    title: "Gor Mahia Book Launch",
    category: "Cultural & Creative Experiences",
    role: "Event Management Team",
    attribution: "Founder experience",
    description: "Cultural book launch.",
    responsibilities: [],
  },
];
