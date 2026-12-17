"use client";

import { getSupabaseClient } from "@/lib/supabase";
import { calculateNextSrs } from "@/lib/srs";
import type {
  LeaderboardEntry,
  PracticeMode,
  SrsRating,
  UserStats,
  UserVocabProgress,
} from "@/types/vocab";

const LS_PROGRESS_KEY = "toeic500_progress_v1";
const LS_STATS_KEY = "toeic500_stats_v1";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadLocalProgress(): Record<number, UserVocabProgress> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LS_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLocalProgress(map: Record<number, UserVocabProgress>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_PROGRESS_KEY, JSON.stringify(map));
}

export function loadLocalStats(): UserStats {
  if (typeof window === "undefined") {
    return {
      displayName: "Học viên TOEIC",
      dailyGoal: 20,
      streakCount: 0,
      lastStudyDate: null,
      todayReviewed: 0,
    };
  }
  try {
    const raw = localStorage.getItem(LS_STATS_KEY);
    if (!raw) {
      return {
        displayName: "Học viên TOEIC",
        dailyGoal: 20,
        streakCount: 0,
        lastStudyDate: null,
        todayReviewed: 0,
      };
    }
    const parsed: UserStats = JSON.parse(raw);
    if (parsed.lastStudyDate !== todayIsoDate()) {
      parsed.todayReviewed = 0;
    }
    return parsed;
  } catch {
    return {
      displayName: "Học viên TOEIC",
      dailyGoal: 20,
      streakCount: 0,
      lastStudyDate: null,
      todayReviewed: 0,
    };
  }
}

export function saveLocalStats(stats: UserStats) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_STATS_KEY, JSON.stringify(stats));
}

function updateStreak(stats: UserStats): UserStats {
  const today = todayIsoDate();
  if (stats.lastStudyDate === today) {
    return { ...stats, todayReviewed: stats.todayReviewed + 1 };
  }
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak =
    stats.lastStudyDate === yesterday ? stats.streakCount + 1 : 1;
  return {
    ...stats,
    streakCount: nextStreak,
    lastStudyDate: today,
    todayReviewed: 1,
  };
}

export async function loadProgressFromCloud(
  userId: string
): Promise<{ progress: Record<number, UserVocabProgress>; stats: UserStats } | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const [{ data: rows }, { data: profile }] = await Promise.all([
    supabase.from("user_vocab_progress").select("*").eq("user_id", userId),
    supabase.from("user_profiles").select("*").eq("id", userId).single(),
  ]);

  const progressMap: Record<number, UserVocabProgress> = {};
  if (rows) {
    for (const r of rows) {
      progressMap[r.vocab_id] = {
        vocab_id: r.vocab_id,
        status: r.status,
        ease_factor: r.ease_factor,
        interval_days: r.interval_days,
        repetitions: r.repetitions,
        next_review_at: r.next_review_at,
        wrong_count: r.wrong_count,
        correct_count: r.correct_count,
        last_reviewed_at: r.last_reviewed_at,
      };
    }
  }

  const localStats = loadLocalStats();
  const stats: UserStats = {
    displayName: profile?.display_name ?? localStats.displayName,
    dailyGoal: profile?.daily_goal ?? 20,
    streakCount: profile?.streak_count ?? 0,
    lastStudyDate: profile?.last_study_date ?? null,
    todayReviewed:
      profile?.last_study_date === todayIsoDate() ? localStats.todayReviewed : 0,
  };

  return { progress: progressMap, stats };
}

export async function recordReview(params: {
  vocabId: number;
  rating: SrsRating;
  mode: PracticeMode;
  currentMap: Record<number, UserVocabProgress>;
  currentStats: UserStats;
  userId?: string | null;
}): Promise<{
  nextMap: Record<number, UserVocabProgress>;
  nextStats: UserStats;
  updatedItem: UserVocabProgress;
}> {
  const { vocabId, rating, mode, currentMap, currentStats, userId } = params;
  const updatedItem = calculateNextSrs(currentMap[vocabId], vocabId, rating);
  const nextMap = { ...currentMap, [vocabId]: updatedItem };
  const nextStats = updateStreak(currentStats);

  saveLocalProgress(nextMap);
  saveLocalStats(nextStats);

  const supabase = getSupabaseClient();
  if (supabase && userId) {
    await Promise.all([
      supabase.from("user_vocab_progress").upsert({
        user_id: userId,
        ...updatedItem,
      }),
      supabase.from("study_logs").insert({
        user_id: userId,
        vocab_id: vocabId,
        mode,
        is_correct: rating !== "again",
      }),
      supabase
        .from("user_profiles")
        .update({
          streak_count: nextStats.streakCount,
          last_study_date: nextStats.lastStudyDate,
        })
        .eq("id", userId),
    ]);
  }

  return { nextMap, nextStats, updatedItem };
}

export async function fetchGroupLeaderboard(): Promise<LeaderboardEntry[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("group_leaderboard")
    .select("*")
    .order("mastered_count", { ascending: false })
    .limit(15);
  return (data as LeaderboardEntry[]) ?? [];
}
