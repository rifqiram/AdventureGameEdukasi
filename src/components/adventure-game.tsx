"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  getMissionsForPhase,
  MISSIONS,
  PHASES,
  type Mission,
  type PhaseId,
  type Question,
} from "@/lib/game-data";
import {
  createInitialProgress,
  parseProgress,
  PROGRESS_STORAGE_KEY,
  starsForScore,
  type Progress,
} from "@/lib/progress";

type Screen = "home" | "phases" | "map" | "instructions" | "quiz" | "results";
type Feedback = { kind: "correct" | "wrong"; message: string };
type MissionResult = { score: number; stars: number };

const SUBJECT_THEMES: Record<Mission["subject"], string> = {
  "Bahasa Inggris": "/assets/images/tema-inggris.jpg",
  Matematika: "/assets/images/tema-matematika.jpg",
  IPAS: "/assets/images/tema-ipa.jpg",
};

function isMissionUnlocked(
  mission: Mission,
  missionsInPhase: Mission[],
  progress: Progress,
): boolean {
  const index = missionsInPhase.findIndex((item) => item.id === mission.id);
  return index <= 0 || progress.completedMissionIds.includes(missionsInPhase[index - 1].id);
}

export default function AdventureGame() {
  const [screen, setScreen] = useState<Screen>("home");
  const [progress, setProgress] = useState<Progress>(createInitialProgress);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [requiresProgressReset, setRequiresProgressReset] = useState(false);
  const [storageIssue, setStorageIssue] = useState<string | null>(null);
  const [audioIssue, setAudioIssue] = useState<string | null>(null);
  const [selectedPhase, setSelectedPhase] = useState<PhaseId | null>(null);
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [result, setResult] = useState<MissionResult | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const selectedMission = MISSIONS.find((mission) => mission.id === selectedMissionId);
  const activePhase = PHASES.find((phase) => phase.id === selectedPhase);
  const missionsInPhase = useMemo(
    () => (selectedPhase === null ? [] : getMissionsForPhase(selectedPhase)),
    [selectedPhase],
  );
  const currentQuestion: Question | undefined =
    selectedMission?.questions[questionIndex];

  /* eslint-disable react-hooks/set-state-in-effect -- Browser storage must be read after hydration to keep server and client markup consistent. */
  useEffect(() => {
    let storedValue: string | null;
    try {
      storedValue = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    } catch {
      setStorageIssue("Penyimpanan browser tidak dapat dibaca. Progres mungkin tidak tersimpan.");
      setStorageLoaded(true);
      return;
    }

    if (storedValue) {
      try {
        setProgress(parseProgress(storedValue));
      } catch {
        setRequiresProgressReset(true);
        setStorageIssue("Data progres lama tidak terbaca. Mulai progres baru untuk melanjutkan.");
      }
    }

    const params = new URLSearchParams(window.location.search);
    const phaseParam = params.get("phase");
    const missionParam = params.get("mission");
    const phaseId = phaseParam === "1" || phaseParam === "2" || phaseParam === "3"
      ? Number(phaseParam) as PhaseId
      : null;
    const mission = MISSIONS.find(
      (item) => item.id === missionParam && item.phase === phaseId && getMissionsForPhase(item.phase)[0]?.id === item.id,
    );

    if (mission) {
      setSelectedPhase(mission.phase);
      setSelectedMissionId(mission.id);
      setQuestionIndex(0);
      setWrongAttempts(0);
      setSessionScore(0);
      setFeedback(null);
      setResult(null);
      setProgress((current) => ({ ...current, lastPhase: mission.phase }));
      setScreen("instructions");
    }

    setStorageLoaded(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* eslint-disable react-hooks/set-state-in-effect -- Surface storage write failures to the player. */
  useEffect(() => {
    if (!storageLoaded || requiresProgressReset) {
      return;
    }

    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setStorageIssue("Progres hanya tersimpan selama halaman ini terbuka karena penyimpanan browser gagal.");
    }
  }, [progress, requiresProgressReset, storageLoaded]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* eslint-disable react-hooks/set-state-in-effect -- Audio setup errors are reported in the interface. */
  useEffect(() => {
    if (!progress.soundEnabled) {
      return;
    }

    if (typeof window.AudioContext === "undefined") {
      return;
    }

    let context: AudioContext;
    try {
      context = new window.AudioContext();
      audioContextRef.current = context;
    } catch {
      setAudioIssue("Musik dan efek suara tidak dapat dijalankan di browser ini.");
      return;
    }

    const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46];
    let noteIndex = 0;
    const playNote = () => {
      if (context.state !== "running") {
        return;
      }

      const start = context.currentTime;
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(notes[noteIndex % notes.length], start);
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.012, start + 0.06);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.56);
      noteIndex += 1;
    };

    void context
      .resume()
      .then(playNote)
      .catch(() => setAudioIssue("Musik tidak dapat diputar. Coba aktifkan kembali suaranya."));
    const timer = window.setInterval(playNote, 1900);

    return () => {
      window.clearInterval(timer);
      if (audioContextRef.current === context) {
        audioContextRef.current = null;
      }
      void context.close();
    };
  }, [progress.soundEnabled]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function playSuccessSound() {
    const context = audioContextRef.current;
    if (!context || context.state !== "running") {
      return;
    }

    const start = context.currentTime;
    [659.25, 783.99, 987.77].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      const noteStart = start + index * 0.09;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      volume.gain.setValueAtTime(0.0001, noteStart);
      volume.gain.exponentialRampToValueAtTime(0.035, noteStart + 0.03);
      volume.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.42);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.43);
    });
  }

  function selectPhase(phaseId: PhaseId) {
    setSelectedPhase(phaseId);
    setProgress((current) => ({ ...current, lastPhase: phaseId }));
    setScreen("map");
  }

  function selectMission(mission: Mission) {
    const phaseMissions = getMissionsForPhase(mission.phase);
    if (!isMissionUnlocked(mission, phaseMissions, progress)) {
      return;
    }

    setSelectedPhase(mission.phase);
    setSelectedMissionId(mission.id);
    setQuestionIndex(0);
    setWrongAttempts(0);
    setSessionScore(0);
    setFeedback(null);
    setResult(null);
    setProgress((current) => ({ ...current, lastPhase: mission.phase }));
    setScreen("instructions");
  }

  function continueAdventure() {
    selectPhase(progress.lastPhase ?? 1);
  }

  function toggleSound() {
    setAudioIssue(null);
    if (!progress.soundEnabled && typeof window.AudioContext === "undefined") {
      setAudioIssue("Browser ini belum mendukung musik dan efek suara.");
      return;
    }
    setProgress((current) => ({ ...current, soundEnabled: !current.soundEnabled }));
  }

  function resetProgress() {
    try {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
      setStorageIssue(null);
    } catch {
      setStorageIssue("Progres lama tidak dapat dihapus. Browser menolak perubahan penyimpanan.");
    }

    setProgress(createInitialProgress());
    setRequiresProgressReset(false);
  }

  function chooseAnswer(optionIndex: number) {
    if (!currentQuestion || feedback?.kind === "correct") {
      return;
    }

    if (optionIndex === currentQuestion.correctIndex) {
      setSessionScore((score) => score + (wrongAttempts === 0 ? 10 : 5));
      setFeedback({ kind: "correct", message: "Hebat! Jawabanmu benar." });
      playSuccessSound();
      return;
    }

    setWrongAttempts((attempts) => attempts + 1);
    setFeedback({ kind: "wrong", message: "Belum tepat. Coba lagi, kamu pasti bisa!" });
  }

  function advanceQuestion() {
    if (!selectedMission || !currentQuestion) {
      return;
    }

    if (questionIndex < selectedMission.questions.length - 1) {
      setQuestionIndex((index) => index + 1);
      setWrongAttempts(0);
      setFeedback(null);
      return;
    }

    const maximumScore = selectedMission.questions.length * 10;
    const stars = starsForScore(sessionScore, maximumScore);
    setResult({ score: sessionScore, stars });
    setProgress((current) => ({
      ...current,
      completedMissionIds: current.completedMissionIds.includes(selectedMission.id)
        ? current.completedMissionIds
        : [...current.completedMissionIds, selectedMission.id],
      bestScores: {
        ...current.bestScores,
        [selectedMission.id]: Math.max(
          current.bestScores[selectedMission.id] ?? 0,
          sessionScore,
        ),
      },
      lastPhase: selectedMission.phase,
    }));
    setScreen("results");
  }

  function replayMission() {
    if (selectedMission) {
      selectMission(selectedMission);
    }
  }

  const hasProgress =
    progress.completedMissionIds.length > 0 || progress.lastPhase !== null;

  return (
    <main className="game-shell">
      <header className="topbar">
        <button
          aria-label="Kembali ke beranda"
          className="brand-button"
          onClick={() => setScreen("home")}
          type="button"
        >
          <span className="brand-mark" aria-hidden="true">✦</span>
          <span>Jelajah Ilmu</span>
        </button>
        <button
          aria-pressed={progress.soundEnabled}
          className={`sound-button ${progress.soundEnabled ? "is-on" : ""}`}
          onClick={toggleSound}
          type="button"
        >
          <span aria-hidden="true">{progress.soundEnabled ? "♫" : "♪"}</span>
          Musik & suara: {progress.soundEnabled ? "Nyala" : "Mati"}
        </button>
      </header>

      {(storageIssue || audioIssue) && (
        <div className="notice-stack" role="status">
          {storageIssue && (
            <div className="notice">
              <span>{storageIssue}</span>
              {requiresProgressReset && (
                <button className="notice-action" onClick={resetProgress} type="button">
                  Mulai progres baru
                </button>
              )}
            </div>
          )}
          {audioIssue && (
            <div className="notice">
              <span>{audioIssue}</span>
              <button
                aria-label="Tutup pesan audio"
                className="notice-close"
                onClick={() => setAudioIssue(null)}
                type="button"
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}

      {screen === "home" && (
        <section className="home-screen">
          <div className="hero-panel">
            <div className="hero-copy">
              <span className="eyebrow">Game petualangan edukasi SD</span>
              <h1>Siap menjelajah dan belajar?</h1>
              <p>
                Kumpulkan bintang dengan menyelesaikan misi Bahasa Inggris,
                Matematika, dan IPAS. Tidak ada timer—main dengan santai!
              </p>
              <div className="hero-actions">
                <button
                  className="button button-primary"
                  onClick={() => setScreen("phases")}
                  type="button"
                >
                  Mulai petualangan <span aria-hidden="true">→</span>
                </button>
                {hasProgress && (
                  <button
                    className="button button-secondary"
                    onClick={continueAdventure}
                    type="button"
                  >
                    Lanjutkan
                  </button>
                )}
                <a className="button button-secondary" href="/pov">
                  Demo POV 3D
                </a>
              </div>
              <div className="subject-pills" aria-label="Mata pelajaran">
                <span>Bahasa Inggris</span>
                <span>Matematika</span>
                <span>IPAS</span>
              </div>
            </div>
            <div className="hero-art" aria-label="Peta petualangan tiga fase">
              <Image
                alt=""
                className="hero-map"
                height={640}
                priority
                src="/assets/peta-ekspedisi.svg"
                unoptimized
                width={960}
              />
              <div className="hero-npc-stage">
                <Image
                  alt="Siswa laki-laki berseragam sedang menjelajah"
                  className="hero-npc hero-npc-boy"
                  height={694}
                  priority
                  src="/assets/npc/Screenshot%202026-12-09%20225753.png"
                  unoptimized
                  width={300}
                />
                <Image
                  alt="Siswi berseragam sedang melambaikan tangan"
                  className="hero-npc hero-npc-girl"
                  height={649}
                  priority
                  src="/assets/npc/Screenshot%202026-12-09%20225812.png"
                  unoptimized
                  width={313}
                />
              </div>
            </div>
          </div>
          <div className="home-footnote">
            <span aria-hidden="true">☀</span>
            Petualangan seru untuk kelas 1 sampai 6
          </div>
        </section>
      )}

      {screen === "phases" && (
        <section className="content-screen">
          <div className="screen-heading">
            <button className="text-button" onClick={() => setScreen("home")} type="button">
              ← Beranda
            </button>
            <span className="eyebrow">Pilih petualanganmu</span>
            <h1>Pilih fase kelas</h1>
            <p>Setiap dunia berisi misi yang sesuai dengan tingkat kelasmu.</p>
          </div>
          <div className="phase-grid">
            {PHASES.map((phase) => (
              <button
                className={`phase-card phase-${phase.accent}`}
                key={phase.id}
                onClick={() => selectPhase(phase.id)}
                style={{ backgroundImage: `linear-gradient(180deg, rgba(255,255,255,.15), rgba(20,55,72,.72)), url("${phase.background}")` }}
                type="button"
              >
                <span className="phase-grade">{phase.grades}</span>
                <span className="phase-world">{phase.world}</span>
                <span className="phase-description">{phase.description}</span>
                <span aria-hidden="true" className="phase-arrow">→</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {screen === "map" && activePhase && (
        <section
          className="content-screen map-screen"
          style={{ backgroundImage: `linear-gradient(180deg, rgba(255,255,255,.74), rgba(255,255,255,.94)), url("${activePhase.background}")` }}
        >
          <div className="screen-heading">
            <button className="text-button" onClick={() => setScreen("phases")} type="button">
              ← Pilih fase lain
            </button>
            <span className="eyebrow">{activePhase.title} · {activePhase.grades}</span>
            <h1>{activePhase.world}</h1>
            <p>Pilih misi yang terbuka di peta petualangan.</p>
          </div>
          <div className="mission-list">
            {missionsInPhase.map((mission, index) => {
              const isComplete = progress.completedMissionIds.includes(mission.id);
              const isUnlocked = isMissionUnlocked(mission, missionsInPhase, progress);
              const bestScore = progress.bestScores[mission.id];
              return (
                <article
                  className={`mission-card ${isUnlocked ? "is-unlocked" : "is-locked"} ${isComplete ? "is-complete" : ""}`}
                  key={mission.id}
                >
                  <div className="mission-number" aria-hidden="true">
                    {isComplete ? "✓" : isUnlocked ? index + 1 : "🔒"}
                  </div>
                  <div className="mission-copy">
                    <span className="mission-kicker">Misi {index + 1}</span>
                    <h2>{mission.subject}</h2>
                    <p>{mission.questions.length} soal pilihan ganda</p>
                    {bestScore !== undefined && (
                      <span className="best-score">Skor terbaik: {bestScore}/{mission.questions.length * 10}</span>
                    )}
                  </div>
                  <div className="mission-action">
                    <span className={`status-pill ${isComplete ? "status-done" : isUnlocked ? "status-open" : "status-locked"}`}>
                      {isComplete ? "Selesai" : isUnlocked ? "Terbuka" : "Terkunci"}
                    </span>
                    <button
                      aria-label={`${isUnlocked ? "Buka" : "Misi terkunci"}: ${mission.subject}`}
                      className="button button-small button-secondary"
                      disabled={!isUnlocked}
                      onClick={() => selectMission(mission)}
                      type="button"
                    >
                      {isComplete ? "Main lagi" : isUnlocked ? "Pilih misi" : "Terkunci"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="map-hint">Selesaikan satu misi untuk membuka misi berikutnya.</p>
        </section>
      )}

      {screen === "instructions" && selectedMission && activePhase && (
        <section className="content-screen centered-screen">
          <button className="text-button align-left" onClick={() => setScreen("map")} type="button">
            ← Kembali ke peta
          </button>
          <div className="instruction-card">
            <span className="eyebrow">{activePhase.world} · Misi {missionsInPhase.findIndex((mission) => mission.id === selectedMission.id) + 1}</span>
            <div className="instruction-icon" aria-hidden="true">✦</div>
            <h1>{selectedMission.subject}</h1>
            <p>
              Jawab {selectedMission.questions.length} soal untuk menyelesaikan misi.
              Kalau jawabanmu belum tepat, kamu bisa mencoba lagi.
            </p>
            <div className="instruction-facts">
              <span><strong>{selectedMission.questions.length}</strong> soal</span>
              <span><strong>Tanpa</strong> timer</span>
              <span><strong>1–3</strong> bintang</span>
            </div>
            <button className="button button-primary" onClick={() => setScreen("quiz")} type="button">
              Mulai misi <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      )}

      {screen === "quiz" && selectedMission && currentQuestion && (
        <section
          className="content-screen quiz-screen"
          style={{
            backgroundImage: `url("${SUBJECT_THEMES[selectedMission.subject]}")`,
          }}
        >
          <div className="quiz-topline">
            <button className="text-button" onClick={() => setScreen("map")} type="button">
              ← Keluar ke peta
            </button>
            <span className="quiz-subject">{selectedMission.subject}</span>
          </div>
          <div className="quiz-progress-copy">
            <span>Soal {questionIndex + 1} dari {selectedMission.questions.length}</span>
            <span>{sessionScore} poin</span>
          </div>
          <div
            aria-label={`Progres soal ${questionIndex + 1} dari ${selectedMission.questions.length}`}
            aria-valuemax={selectedMission.questions.length}
            aria-valuemin={0}
            aria-valuenow={questionIndex + 1}
            className="progress-track"
            role="progressbar"
          >
            <span style={{ width: `${((questionIndex + 1) / selectedMission.questions.length) * 100}%` }} />
          </div>
          <article className="question-card">
            <span className="question-number">Tantangan {questionIndex + 1}</span>
            <h1>{currentQuestion.prompt}</h1>
            {currentQuestion.image && (
              <Image
                alt={currentQuestion.imageAlt ?? ""}
                className="question-image"
                height={220}
                src={currentQuestion.image}
                unoptimized
                width={220}
              />
            )}
          </article>
          <div aria-label="Pilihan jawaban" className="answer-list">
            {currentQuestion.options.map((option, index) => (
              <button
                className="answer-option"
                disabled={feedback?.kind === "correct"}
                key={`${currentQuestion.id}-${option}`}
                onClick={() => chooseAnswer(index)}
                type="button"
              >
                <span className="answer-letter">{String.fromCharCode(65 + index)}</span>
                <span>{option}</span>
                <span aria-hidden="true" className="answer-chevron">›</span>
              </button>
            ))}
          </div>
          <div aria-live="polite" className={`answer-feedback ${feedback ? `feedback-${feedback.kind}` : ""}`}>
            {feedback?.message ?? "Pilih jawaban yang menurutmu benar."}
          </div>
          {feedback?.kind === "correct" && (
            <button className="button button-primary next-question" onClick={advanceQuestion} type="button">
              {questionIndex === selectedMission.questions.length - 1 ? "Lihat hasil misi" : "Lanjut soal"}
              <span aria-hidden="true">→</span>
            </button>
          )}
        </section>
      )}

      {screen === "results" && selectedMission && result && (
        <section className="content-screen centered-screen">
          <div className="result-card">
            <div aria-label={`${result.stars} bintang`} className="result-stars">
              {"★".repeat(result.stars)}{"☆".repeat(3 - result.stars)}
            </div>
            <span className="eyebrow">Misi selesai</span>
            <h1>Kerja bagus!</h1>
            <p>Kamu sudah menyelesaikan misi {selectedMission.subject}.</p>
            <div className="result-score">
              <strong>{result.score}</strong>
              <span>/ {selectedMission.questions.length * 10} poin</span>
            </div>
            <p className="score-hint">Jawaban benar pada percobaan pertama memberi poin lebih banyak.</p>
            <div className="result-actions">
              <button className="button button-primary" onClick={() => setScreen("map")} type="button">
                Kembali ke peta
              </button>
              <button className="button button-secondary" onClick={replayMission} type="button">
                Main lagi
              </button>
            </div>
          </div>
        </section>
      )}

      <footer className="site-footer">
        <span>Belajar sambil berpetualang</span>
        <span>Progres tersimpan di perangkat ini</span>
      </footer>
    </main>
  );
}
