"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Layers,
  Target,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Flame,
  BookOpen,
} from "lucide-react";
import { getAllStories, getAllVocabs } from "@/lib/dataset";
import { useStudy } from "@/context/StudyContext";

export default function DashboardPage() {
  const stories = getAllStories();
  const totalVocabs = getAllVocabs().length;
  const {
    cloudEnabled,
    user,
    progressMap,
    stats,
    leaderboard,
    dueVocabIds,
    mistakeVocabIds,
    masteredCount,
    studiedCount,
  } = useStudy();

  const progressPct = Math.round((studiedCount / totalVocabs) * 100);
  const dailyPct = Math.min(
    100,
    Math.round((stats.todayReviewed / Math.max(1, stats.dailyGoal)) * 100)
  );

  // Show the 6 most relevant stories (in-progress or next unlearned) so Dashboard stays calm & focused
  const featuredStories = useMemo(() => {
    const withProgress = stories.map((story) => {
      const learned = story.vocabs.filter((v) => {
        const p = progressMap[v.id];
        return p && p.status !== "new";
      }).length;
      return { story, learned, completed: learned >= story.vocab_count };
    });
    const activeOrNext = withProgress.filter((x) => !x.completed);
    const picked = activeOrNext.length >= 6 ? activeOrNext.slice(0, 6) : withProgress.slice(0, 6);
    return picked;
  }, [stories, progressMap]);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Calm Executive Header */}
      <header className="flex flex-col justify-between gap-5 border-b border-zinc-200/80 pb-6 sm:flex-row sm:items-end sm:gap-6 sm:pb-8">
        <div className="min-w-0 space-y-2">
          <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
            Xin chào, {stats.displayName}
          </h1>
          <p className="text-sm text-zinc-500 sm:text-[15px]">
            509 từ vựng cốt lõi và 1.198 cặp từ đồng nghĩa Paraphrase chuẩn đề TOEIC mới.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:shrink-0 sm:items-center sm:gap-3">
          <Link
            href={dueVocabIds.length > 0 ? "/flashcards?filter=due" : "/flashcards"}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-center text-[13px] font-semibold text-white shadow-subtle transition hover:bg-zinc-800 sm:px-5 sm:text-sm"
          >
            <Layers className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {dueVocabIds.length > 0
                ? `Ôn ${dueVocabIds.length} từ đến hạn`
                : "Học Flashcard"}
            </span>
          </Link>
          <Link
            href="/practice"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-center text-[13px] font-semibold text-zinc-800 shadow-subtle transition hover:border-zinc-300 hover:bg-zinc-50 sm:px-5 sm:text-sm"
          >
            <Target className="h-4 w-4 shrink-0 text-blue-600" />
            <span>Luyện đề</span>
          </Link>
        </div>
      </header>

      {/* 4 Spacious Metric Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="min-w-0 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-subtle sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500 sm:text-[13px]">
            <span className="truncate">Đến hạn ôn tập</span>
            <Clock className="h-4 w-4 shrink-0 text-zinc-400" />
          </div>
          <div className="mt-2.5 font-display text-2xl font-bold text-zinc-900 sm:mt-3 sm:text-3xl">
            {dueVocabIds.length}
          </div>
          <Link
            href="/flashcards?filter=due"
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 sm:mt-3 sm:text-[13px]"
          >
            Ôn ngay <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="min-w-0 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-subtle sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500 sm:text-[13px]">
            <span className="truncate">Đã thuộc sâu</span>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          </div>
          <div className="mt-2.5 font-display text-2xl font-bold text-zinc-900 sm:mt-3 sm:text-3xl">
            {masteredCount}
            <span className="ml-1 text-xs font-normal text-zinc-400 sm:ml-1.5 sm:text-sm">
              / {totalVocabs}
            </span>
          </div>
          <div className="mt-2.5 truncate text-xs text-zinc-500 sm:mt-3 sm:text-[13px]">
            Đã học {studiedCount} từ ({progressPct}%)
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-subtle sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500 sm:text-[13px]">
            <span className="truncate">Sổ từ hay sai</span>
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          </div>
          <div className="mt-2.5 font-display text-2xl font-bold text-zinc-900 sm:mt-3 sm:text-3xl">
            {mistakeVocabIds.length}
          </div>
          <Link
            href="/dictionary?status=mistakes"
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-zinc-900 sm:mt-3 sm:text-[13px]"
          >
            Xem sổ sai <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="min-w-0 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-subtle sm:p-6">
          <div className="flex items-center justify-between gap-1.5 text-[11.5px] font-medium text-zinc-500 sm:text-[13px]">
            <span className="truncate">Mục tiêu ngày</span>
            <Flame className="h-3.5 w-3.5 shrink-0 text-amber-500 sm:h-4 sm:w-4" />
          </div>
          <div className="mt-2.5 font-display text-2xl font-bold text-zinc-900 sm:mt-3 sm:text-3xl">
            {stats.todayReviewed}
            <span className="ml-1 text-xs font-normal text-zinc-400 sm:ml-1.5 sm:text-sm">
              / {stats.dailyGoal}
            </span>
          </div>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 sm:mt-4">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Split: Featured Stories (6) + Group Leaderboard */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="min-w-0 space-y-5 lg:col-span-8">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-zinc-900 sm:gap-2.5 sm:text-lg">
              <BookOpen className="h-5 w-5 shrink-0 text-blue-600" />
              <span>Học tiếp câu chuyện</span>
            </h2>
            <Link
              href="/stories"
              className="shrink-0 text-[13px] font-semibold text-blue-600 transition hover:text-blue-700"
            >
              <span className="sm:hidden">Xem tất cả →</span>
              <span className="hidden sm:inline">Xem tất cả 20 câu chuyện →</span>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {featuredStories.map(({ story, learned }) => {
              const pct = Math.round((learned / story.vocab_count) * 100);

              return (
                <Link
                  key={story.story_number}
                  href={`/stories/${story.story_number}`}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-subtle transition hover:border-blue-300 hover:shadow-card"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span className="font-medium">Câu chuyện {story.story_number}</span>
                      <span>
                        {learned}/{story.vocab_count} từ
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-[16px] font-bold leading-snug text-zinc-900 group-hover:text-blue-600">
                      {story.title}
                    </h3>
                  </div>

                  <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Group Leaderboard */}
        <aside className="min-w-0 space-y-5 lg:col-span-4">
          <h2 className="flex items-center gap-2.5 font-display text-base font-bold text-zinc-900 sm:text-lg">
            <Trophy className="h-5 w-5 text-amber-500" />
            Bảng thi đua nhóm
          </h2>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-subtle sm:p-6">
            {cloudEnabled && user ? (
              leaderboard.length > 0 ? (
                <ul className="divide-y divide-zinc-100">
                  {leaderboard.map((member, idx) => (
                    <li
                      key={member.user_id}
                      className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            idx === 0 ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-zinc-900">
                            {member.display_name}
                          </div>
                          <div className="mt-0.5 text-xs text-zinc-500">
                            {member.streak_count} ngày · {member.studied_count} từ đã học
                          </div>
                        </div>
                      </div>
                      <div className="pl-2 text-right">
                        <div className="text-sm font-bold text-emerald-600">
                          {member.mastered_count}
                        </div>
                        <div className="text-[11px] text-zinc-400">đã thuộc</div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13.5px] leading-relaxed text-zinc-500">
                  Chưa có lượt ôn tập nào trong nhóm. Hãy học vài thẻ Flashcard để ghi danh đầu
                  tiên.
                </p>
              )
            ) : (
              <div className="space-y-2.5 text-[13.5px] leading-relaxed text-zinc-500">
                <p className="font-semibold text-zinc-900">
                  {cloudEnabled ? "Đăng nhập để xem bảng thi đua nhóm" : "Chế độ Local Mode"}
                </p>
                <p>
                  {cloudEnabled
                    ? "Bấm nút Đăng nhập để đồng bộ tiến độ học và xếp hạng cùng nhóm."
                    : "Tiến độ đang lưu trực tiếp trên trình duyệt của bạn."}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
