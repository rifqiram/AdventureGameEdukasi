import questionData from "@/data/questions.json";

export type PhaseId = 1 | 2 | 3;
export type Subject = "Bahasa Inggris" | "Matematika" | "IPAS";

export type Question = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  image?: string;
  imageAlt?: string;
};

export type Mission = {
  id: string;
  phase: PhaseId;
  subject: Subject;
  title: string;
  questions: Question[];
};

function toPhaseId(value: number): PhaseId {
  if (value === 1 || value === 2 || value === 3) {
    return value;
  }

  throw new Error(`Fase soal tidak valid: ${value}`);
}

function toSubject(value: string): Subject {
  if (value === "Bahasa Inggris" || value === "Matematika" || value === "IPAS") {
    return value;
  }

  throw new Error(`Mata pelajaran tidak dikenal: ${value}`);
}

export const MISSIONS: Mission[] = questionData.missions.map((mission) => ({
  id: mission.id,
  phase: toPhaseId(mission.phase),
  subject: toSubject(mission.subject),
  title: mission.title,
  questions: mission.questions.map((question) => {
    if (
      question.options.length < 2 ||
      question.correctIndex < 0 ||
      question.correctIndex >= question.options.length
    ) {
      throw new Error(`Pilihan atau kunci jawaban tidak valid: ${question.id}`);
    }

    return {
      id: question.id,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      image: "image" in question ? question.image : undefined,
      imageAlt: "imageAlt" in question ? question.imageAlt : undefined,
    };
  }),
}));

export const PHASES: {
  id: PhaseId;
  title: string;
  grades: string;
  world: string;
  description: string;
  background: string;
  accent: string;
}[] = [
  {
    id: 1,
    title: "Fase 1",
    grades: "Kelas 1–2",
    world: "Pulau Ceria",
    description: "Jelajahi kebun, bentuk, angka, dan alam sekitar.",
    background: "/assets/fase-1/latar-pulau-ceria.svg",
    accent: "mint",
  },
  {
    id: 2,
    title: "Fase 2",
    grades: "Kelas 3–4",
    world: "Kota Pengetahuan",
    description: "Selesaikan misi di sekolah, pasar, dan laboratorium.",
    background: "/assets/fase-2/latar-kota-pengetahuan.svg",
    accent: "blue",
  },
  {
    id: 3,
    title: "Fase 3",
    grades: "Kelas 5–6",
    world: "Ekspedisi Bumi dan Angkasa",
    description: "Temukan rahasia ekosistem, air, dan tata surya.",
    background: "/assets/fase-3/latar-ekspedisi-bumi-angkasa.svg",
    accent: "purple",
  },
];

export function getMissionsForPhase(phase: PhaseId): Mission[] {
  return MISSIONS.filter((mission) => mission.phase === phase);
}
