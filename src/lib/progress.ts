import type { PhaseId } from "@/lib/game-data";

export const PROGRESS_STORAGE_KEY = "adventure-game-sd-progress-v1";

export type Progress = {
  completedMissionIds: string[];
  bestScores: Record<string, number>;
  soundEnabled: boolean;
  lastPhase: PhaseId | null;
};

export function createInitialProgress(): Progress {
  return {
    completedMissionIds: [],
    bestScores: {},
    soundEnabled: false,
    lastPhase: null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseProgress(raw: string): Progress {
  let value: unknown;

  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("Data progres tersimpan bukan JSON yang valid.");
  }

  if (
    !isRecord(value) ||
    !Array.isArray(value.completedMissionIds) ||
    !value.completedMissionIds.every((id) => typeof id === "string") ||
    !isRecord(value.bestScores) ||
    typeof value.soundEnabled !== "boolean" ||
    !(
      value.lastPhase === null ||
      value.lastPhase === 1 ||
      value.lastPhase === 2 ||
      value.lastPhase === 3
    )
  ) {
    throw new Error("Struktur data progres tersimpan tidak sesuai.");
  }

  const bestScores: Record<string, number> = {};
  for (const [missionId, score] of Object.entries(value.bestScores)) {
    if (typeof score !== "number" || !Number.isFinite(score) || score < 0) {
      throw new Error(`Skor tersimpan tidak valid untuk misi ${missionId}.`);
    }
    bestScores[missionId] = score;
  }

  return {
    completedMissionIds: value.completedMissionIds,
    bestScores,
    soundEnabled: value.soundEnabled,
    lastPhase: value.lastPhase,
  };
}

export function starsForScore(score: number, maximumScore: number): number {
  const ratio = maximumScore === 0 ? 0 : score / maximumScore;

  if (ratio >= 0.9) {
    return 3;
  }
  if (ratio >= 0.7) {
    return 2;
  }
  return 1;
}
