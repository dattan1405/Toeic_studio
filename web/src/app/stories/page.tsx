"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getAllStories } from "@/lib/dataset";
import { useStudy } from "@/context/StudyContext";

export default function StoriesListPage() {
  const stories = getAllStories();
  const { progressMap } = useStudy();

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="border-b border-zinc-200/80 pb-5 sm:pb-6">
        <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
          20 Câu Chuyện Từ Vựng TOEIC
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-500 sm:text-[15px]">
          Đọc từ vựng lồng ghép trong ngữ cảnh câu chuyện, chạm vào từng từ để nghe phát âm US/UK và
          học các cặp từ đồng nghĩa Paraphrase.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {stories.map((story) => {
          const mastered = story.vocabs.filter(
            (v) => progressMap[v.id]?.status === "mastered"
          ).length;
          const studied = story.vocabs.filter(
            (v) => progressMap[v.id] && progressMap[v.id].status !== "new"
          ).length;
          const pct = Math.round((studied / story.vocab_count) * 100);

          return (
            <Link
              key={story.story_number}
              href={`/stories/${story.story_number}`}
              className="group flex min-w-0 flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-subtle transition hover:border-blue-300 hover:shadow-card sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-medium">Câu chuyện {story.story_number}</span>
                  <span className="rounded-lg bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-600">
                    {story.vocab_count} từ
                  </span>
                </div>

                <h2 className="mt-3 font-display text-[17px] font-bold leading-snug text-zinc-900 group-hover:text-blue-600">
                  {story.title}
                </h2>
              </div>

              <div className="mt-6 border-t border-zinc-100 pt-4">
                <div className="mb-2 flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    Đã học {studied}/{story.vocab_count} · Thuộc {mastered}
                  </span>
                  <span className="font-semibold text-zinc-800">{pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-3.5 flex items-center justify-end gap-1 text-[13px] font-semibold text-zinc-500 group-hover:text-blue-600">
                  Vào đọc <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
