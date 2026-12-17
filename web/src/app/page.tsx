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
    <div className="space-y-10">
      {/* Calm Executive Header */}
      <header className="flex flex-col justify-between gap-6 border-b border-zinc-200/80 pb-8 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
            Xin chào, {stats.displayName}
          </h1>
          <p className="text-[15px] text-zinc-500">
            509 từ vựng cốt lõi và 1.198 cặp từ đồng nghĩa Paraphrase chuẩn đề TOEIC mới.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={dueVocabIds.length > 0 ? "/flashcards?filter=due" : "/flashcards"}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-subtle transition hover:bg-zinc-800"
          >
            <Layers className="h-4 w-4" />
            {dueVocabIds.length > 0
              ? `Ôn ${dueVocabIds.length} từ đến hạn`
              : "Học Flashcard SRS"}
          </Link>
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 shadow-subtle transition hover:border-zinc-300 hover:bg-zinc-50"
          >
            <Target className="h-4 w-4 text-blue-600" />
            Luyện đề
          </Link>
        </div>
      </header>

      {/* 4 Spacious Metric Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-subtle">
          <div className="flex items-center justify-between text-[13px] font-medium text-zinc-500">
            <span>Đến hạn ôn tập</span>
            <Clock className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-zinc-900">
            {dueVocabIds.length}
          </div>
          <Link
            href="/flashcards?filter=due"
            className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-blue-600 hover:text-blue-700"
          >
            Ôn ngay <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-subtle">
          <div className="flex items-center justify-between text-[13px] font-medium text-zinc-500">
            <span>Đã thuộc sâu</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-zinc-900">
            {masteredCount}
            <span className="ml-1.5 text-sm font-normal text-zinc-400">/ {totalVocabs}</span>
          </div>
          <div className="mt-3 text-[13px] text-zinc-500">
            Đã học {studiedCount} từ ({progressPct}%)
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-subtle">
          <div className="flex items-center justify-between text-[13px] font-medium text-zinc-500">
            <span>Sổ từ hay sai</span>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-zinc-900">
            {mistakeVocabIds.length}
          </div>
          <Link
            href="/dictionary?status=mistakes"
            className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-zinc-600 hover:text-zinc-900"
          >
            Xem sổ sai <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-subtle">
          <div className="flex items-center justify-between text-[13px] font-medium text-zinc-500">
            <span>Mục tiêu hôm nay</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-zinc-900">
            {stats.todayReviewed}
            <span className="ml-1.5 text-sm font-normal text-zinc-400">/ {stats.dailyGoal}</span>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Split: Featured Stories (6) + Group Leaderboard */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-5 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-zinc-900">
              <BookOpen className="h-5 w-5 text-blue-600" />
              Học tiếp câu chuyện
            </h2>
            <Link
              href="/stories"
              className="text-[13px] font-semibold text-blue-600 transition hover:text-blue-700"
            >
              Xem tất cả 20 câu chuyện →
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
        <aside className="space-y-5 lg:col-span-4">
          <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-zinc-900">
            <Trophy className="h-5 w-5 text-amber-500" />
            Bảng thi đua nhóm
          </h2>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-subtle">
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
                    ? "Bấm nút Đăng nhập ở thanh bên trái để đồng bộ tiến độ học và xếp hạng cùng nhóm."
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
