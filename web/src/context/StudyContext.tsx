"use client";

import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import type { User } from "@supabase/supabase-js";
import { getAllVocabs } from "@/lib/dataset";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { isDueForReview } from "@/lib/srs";
import {
  fetchGroupLeaderboard,
  loadLocalProgress,
  loadLocalStats,
  loadProgressFromCloud,
  recordReview,
} from "@/lib/progress-store";
import type {
  LeaderboardEntry,
  PracticeMode,
  SrsRating,
  UserStats,
  UserVocabProgress,
} from "@/types/vocab";

interface StudyContextValue {
  user: User | null;
  cloudEnabled: boolean;
  loading: boolean;
  progressMap: Record<number, UserVocabProgress>;
  stats: UserStats;
  leaderboard: LeaderboardEntry[];
  dueVocabIds: number[];
  mistakeVocabIds: number[];
  masteredCount: number;
  studiedCount: number;
  reviewWord: (vocabId: number, rating: SrsRating, mode: PracticeMode) => Promise<void>;
  signInWithUsername: (username: string, password: string) => Promise<string | null>;
  signUpWithUsername: (
    username: string,
    password: string,
    displayName: string
  ) => Promise<string | null>;
  changePassword: (newPassword: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const USERNAME_EMAIL_DOMAIN = "toeic500.app";
const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;

function resolveAuthEmail(rawInput: string): { email: string; displayFallback: string } | { error: string } {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) {
    return { error: "Vui lòng nhập tên đăng nhập." };
  }
  if (trimmed.includes("@")) {
    return { email: trimmed, displayFallback: trimmed.split("@")[0] || trimmed };
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      error: "Tên đăng nhập dài 3–32 ký tự, chỉ gồm chữ không dấu, số và các ký tự . _ -",
    };
  }
  return {
    email: `${trimmed}@${USERNAME_EMAIL_DOMAIN}`,
    displayFallback: trimmed,
  };
}

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Sai tên đăng nhập hoặc mật khẩu.";
  }
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "Tên đăng nhập này đã được sử dụng.";
  }
  if (lower.includes("different from the old password")) {
    return "Mật khẩu mới phải khác mật khẩu hiện tại.";
  }
  return message;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const cloudEnabled = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [progressMap, setProgressMap] = useState<Record<number, UserVocabProgress>>({});
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [stats, setStats] = useState<UserStats>({
    displayName: "Học viên TOEIC",
    dailyGoal: 20,
    streakCount: 0,
    lastStudyDate: null,
    todayReviewed: 0,
  });

  useEffect(() => {
    setProgressMap(loadLocalProgress());
    setStats(loadLocalStats());

    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getUser().then(async ({ data }) => {
      const currentUser = data.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        const [cloud, board] = await Promise.all([
          loadProgressFromCloud(currentUser.id),
          fetchGroupLeaderboard(),
        ]);
        if (cloud) {
          setProgressMap(cloud.progress);
          setStats(cloud.stats);
        }
        setLeaderboard(board);
      }
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        const [cloud, board] = await Promise.all([
          loadProgressFromCloud(nextUser.id),
          fetchGroupLeaderboard(),
        ]);
        if (cloud) {
          setProgressMap(cloud.progress);
          setStats(cloud.stats);
        }
        setLeaderboard(board);
      } else {
        setLeaderboard([]);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const allVocabs = useMemo(() => getAllVocabs(), []);

  const { dueVocabIds, mistakeVocabIds, masteredCount, studiedCount } = useMemo(() => {
    const due: number[] = [];
    const mistakes: number[] = [];
    let mastered = 0;
    let studied = 0;

    for (const v of allVocabs) {
      const p = progressMap[v.id];
      if (!p || p.status === "new") continue;
      studied += 1;
      if (p.status === "mastered") mastered += 1;
      if (isDueForReview(p)) due.push(v.id);
      if (p.wrong_count > 0) mistakes.push(v.id);
    }

    return {
      dueVocabIds: due,
      mistakeVocabIds: mistakes,
      masteredCount: mastered,
      studiedCount: studied,
    };
  }, [allVocabs, progressMap]);

  const reviewWord = useCallback(
    async (vocabId: number, rating: SrsRating, mode: PracticeMode) => {
      const { nextMap, nextStats } = await recordReview({
        vocabId,
        rating,
        mode,
        currentMap: progressMap,
        currentStats: stats,
        userId: user?.id ?? null,
      });
      setProgressMap(nextMap);
      setStats(nextStats);
      if (user) {
        fetchGroupLeaderboard().then(setLeaderboard);
      }
    },
    [progressMap, stats, user]
  );

  const signInWithUsername = useCallback(async (username: string, password: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return "Chưa cấu hình Supabase (.env.local).";
    const resolved = resolveAuthEmail(username);
    if ("error" in resolved) return resolved.error;
    const { error } = await supabase.auth.signInWithPassword({
      email: resolved.email,
      password,
    });
    return error ? formatAuthError(error.message) : null;
  }, []);

  const signUpWithUsername = useCallback(
    async (username: string, password: string, displayName: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) return "Chưa cấu hình Supabase (.env.local).";
      const resolved = resolveAuthEmail(username);
      if ("error" in resolved) return resolved.error;
      const finalName = displayName.trim() || resolved.displayFallback;
      const { error } = await supabase.auth.signUp({
        email: resolved.email,
        password,
        options: { data: { display_name: finalName, username: resolved.displayFallback } },
      });
      return error ? formatAuthError(error.message) : null;
    },
    []
  );

  const changePassword = useCallback(async (newPassword: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return "Chưa cấu hình Supabase (.env.local).";
    if (newPassword.length < 6) return "Mật khẩu mới cần tối thiểu 6 ký tự.";
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return error ? formatAuthError(error.message) : null;
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  }, []);

  return useMemo(
    () => (
      <StudyContext.Provider
        value={{
          user,
          cloudEnabled,
          loading,
          progressMap,
          stats,
          leaderboard,
          dueVocabIds,
          mistakeVocabIds,
          masteredCount,
          studiedCount,
          reviewWord,
          signInWithUsername,
          signUpWithUsername,
          changePassword,
          signOut,
        }}
      >
        {children}
      </StudyContext.Provider>
    ),
    [
      user,
      cloudEnabled,
      loading,
      progressMap,
      stats,
      leaderboard,
      dueVocabIds,
      mistakeVocabIds,
      masteredCount,
      studiedCount,
      reviewWord,
      signInWithUsername,
      signUpWithUsername,
      changePassword,
      signOut,
      children,
    ]
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudy must be used within StudyProvider");
  return ctx;
}
