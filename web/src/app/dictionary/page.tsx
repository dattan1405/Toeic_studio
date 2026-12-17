"use client";

import React, { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, AlertCircle, Layers } from "lucide-react";
import { getAllStories, POS_LABELS, searchVocabs } from "@/lib/dataset";
import { useStudy } from "@/context/StudyContext";
import { VocabDetailCard } from "@/components/VocabDetailCard";
import { SelectDropdown } from "@/components/SelectDropdown";
import type { VocabItem } from "@/types/vocab";

const INITIAL_VISIBLE_COUNT = 40;

function DictionaryInner() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") ?? "all";

  const stories = getAllStories();
  const { progressMap } = useStudy();

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [storyFilter, setStoryFilter] = useState<string>("all");
  const [posFilter, setPosFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [selected, setSelected] = useState<VocabItem | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_COUNT);
  const detailRef = useRef<HTMLDivElement>(null);

  const storyOptions = useMemo(
    () => [
      { value: "all", label: "Tất cả 20 câu chuyện" },
      ...stories.map((s) => ({
        value: String(s.story_number),
        label: `Truyện ${s.story_number}: ${s.title}`,
      })),
    ],
    [stories]
  );

  const posOptions = useMemo(
    () => [
      { value: "all", label: "Từ loại" },
      ...Object.entries(POS_LABELS).map(([k, v]) => ({ value: k, label: v.label })),
    ],
    []
  );

  const statusOptions = useMemo(
    () => [
      { value: "all", label: "Trạng thái" },
      { value: "mistakes", label: "Hay sai" },
      { value: "new", label: "Chưa học" },
      { value: "learning", label: "Đang ôn" },
      { value: "mastered", label: "Đã thuộc" },
    ],
    []
  );

  const results = useMemo(() => {
    const base = searchVocabs(deferredQuery, {
      storyNumber: storyFilter === "all" ? null : Number(storyFilter),
      pos: posFilter,
    });

    return base.filter((v) => {
      const p = progressMap[v.id];
      if (statusFilter === "mistakes") return Boolean(p && p.wrong_count > 0);
      if (statusFilter === "mastered") return p?.status === "mastered";
      if (statusFilter === "learning") return p?.status === "learning" || p?.status === "review";
      if (statusFilter === "new") return !p || p.status === "new";
      return true;
    });
  }, [deferredQuery, storyFilter, posFilter, statusFilter, progressMap]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [deferredQuery, storyFilter, posFilter, statusFilter]);

  const visibleResults = useMemo(
    () => results.slice(0, visibleCount),
    [results, visibleCount]
  );

  function handleListScroll(e: React.UIEvent<HTMLDivElement>) {
    if (visibleCount >= results.length) return;
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 180) {
      setVisibleCount((prev) => Math.min(results.length, prev + INITIAL_VISIBLE_COUNT));
    }
  }

  const activeVocab = selected ?? results[0] ?? null;

  function handleSelectVocab(v: VocabItem) {
    setSelected(v);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200/80 pb-5 sm:pb-6">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
            Từ Điển & Sổ Từ Hay Sai
          </h1>
          <p className="mt-2 text-sm text-zinc-500 sm:text-[15px]">
            Tra cứu theo từ vựng, nghĩa tiếng Việt, hoặc gõ từ đồng nghĩa để tìm cặp Paraphrase.
          </p>
        </div>

        {statusFilter === "mistakes" && results.length > 0 && (
          <Link
            href="/flashcards?filter=mistakes"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-rose-700 sm:w-auto"
          >
            <Layers className="h-4 w-4" /> Ôn Flashcard {results.length} từ hay sai
          </Link>
        )}
      </header>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-subtle sm:grid-cols-12 sm:p-4">
        <div className="relative min-w-0 sm:col-span-12 xl:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm từ, nghĩa hoặc từ đồng nghĩa (vd: mandatory, required)..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
        </div>

        <SelectDropdown
          value={storyFilter}
          onChange={setStoryFilter}
          options={storyOptions}
          ariaLabel="Lọc theo câu chuyện"
          className="sm:col-span-6 xl:col-span-3"
        />

        <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:col-span-6 xl:col-span-4">
          <SelectDropdown
            value={posFilter}
            onChange={setPosFilter}
            options={posOptions}
            ariaLabel="Lọc theo từ loại"
          />

          <SelectDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
            ariaLabel="Lọc theo trạng thái"
            menuAlign="right"
          />
        </div>
      </div>

      {/* Calm Split View */}
      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-3 lg:col-span-5">
          <div className="text-xs font-medium text-zinc-400">
            Hiển thị {results.length} từ vựng
          </div>
          <div
            onScroll={handleListScroll}
            className="max-h-[360px] space-y-2 overflow-y-auto pr-1 lg:max-h-[660px] lg:pr-1.5"
          >
            {results.length === 0 ? (
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-10 text-center text-sm text-zinc-500">
                Không có từ nào khớp bộ lọc.
              </div>
            ) : (
              <>
                {visibleResults.map((v) => {
                  const p = progressMap[v.id];
                  const isSelected = activeVocab?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVocab(v)}
                      className={`w-full rounded-xl border px-4 py-3.5 text-left transition ${
                        isSelected
                          ? "border-blue-500 bg-blue-50/40 shadow-subtle"
                          : "border-zinc-200/70 bg-white hover:border-zinc-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-[15px] font-bold text-zinc-900">
                          {v.word}
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          {p && p.wrong_count > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
                              <AlertCircle className="h-3 w-3" /> {p.wrong_count}
                            </span>
                          )}
                          <span className="text-xs text-zinc-400">{v.pos}</span>
                        </div>
                      </div>
                      <div className="mt-1 text-[13.5px] leading-relaxed text-zinc-500">
                        {v.meaning_vi}
                      </div>
                    </button>
                  );
                })}
                {visibleCount < results.length && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) =>
                        Math.min(results.length, prev + INITIAL_VISIBLE_COUNT)
                      )
                    }
                    className="w-full rounded-xl border border-zinc-200/80 bg-zinc-50 py-2.5 text-center text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100"
                  >
                    Xem thêm ({visibleCount}/{results.length} từ)
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div ref={detailRef} className="min-w-0 scroll-mt-20 lg:col-span-7">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card sm:p-8 lg:sticky lg:top-6">
            {activeVocab ? (
              <VocabDetailCard vocab={activeVocab} />
            ) : (
              <p className="text-sm text-zinc-500">Chọn một từ bên trái để xem chi tiết.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DictionaryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-zinc-500">Đang tải...</div>}>
      <DictionaryInner />
    </Suspense>
  );
}
