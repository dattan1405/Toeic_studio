import type { SrsRating, UserVocabProgress, VocabStatus } from "@/types/vocab";

const DAY_MS = 24 * 60 * 60 * 1000;

export function createDefaultProgress(vocabId: number): UserVocabProgress {
  return {
    vocab_id: vocabId,
    status: "new",
    ease_factor: 2.5,
    interval_days: 0,
    repetitions: 0,
    next_review_at: new Date().toISOString(),
    wrong_count: 0,
    correct_count: 0,
    last_reviewed_at: null,
  };
}

/**
 * SM-2 Spaced Repetition calculation tailored for TOEIC vocabulary retention.
 */
export function calculateNextSrs(
  current: UserVocabProgress | undefined,
  vocabId: number,
  rating: SrsRating
): UserVocabProgress {
  const prev = current ?? createDefaultProgress(vocabId);
  const now = new Date();

  let ease = prev.ease_factor;
  let reps = prev.repetitions;
  let interval = prev.interval_days;
  let wrongCount = prev.wrong_count;
  let correctCount = prev.correct_count;

  if (rating === "again") {
    reps = 0;
    interval = 1;
    ease = Math.max(1.3, ease - 0.2);
    wrongCount += 1;
  } else if (rating === "hard") {
    reps = Math.max(1, reps);
    interval = reps <= 1 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
    correctCount += 1;
  } else if (rating === "good") {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 6;
    else interval = Math.round(interval * ease);
    correctCount += 1;
  } else if (rating === "easy") {
    reps += 1;
    if (reps === 1) interval = 4;
    else if (reps === 2) interval = 10;
    else interval = Math.round(interval * ease * 1.3);
    ease = Math.min(3.0, ease + 0.15);
    correctCount += 1;
  }

  let status: VocabStatus = "learning";
  if (rating === "again" || reps <= 1) {
    status = "learning";
  } else if (interval >= 14 && reps >= 3) {
    status = "mastered";
  } else {
    status = "review";
  }

  const nextReview = new Date(now.getTime() + interval * DAY_MS);

  return {
    vocab_id: vocabId,
    status,
    ease_factor: Number(ease.toFixed(2)),
    interval_days: interval,
    repetitions: reps,
    next_review_at: nextReview.toISOString(),
    wrong_count: wrongCount,
    correct_count: correctCount,
    last_reviewed_at: now.toISOString(),
  };
}

export function isDueForReview(progress: UserVocabProgress | undefined): boolean {
  if (!progress || progress.status === "new") return false;
  return new Date(progress.next_review_at).getTime() <= Date.now();
}

export function previewIntervals(current: UserVocabProgress | undefined, vocabId: number) {
  return {
    again: calculateNextSrs(current, vocabId, "again").interval_days,
    hard: calculateNextSrs(current, vocabId, "hard").interval_days,
    good: calculateNextSrs(current, vocabId, "good").interval_days,
    easy: calculateNextSrs(current, vocabId, "easy").interval_days,
  };
}
