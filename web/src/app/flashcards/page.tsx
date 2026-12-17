"use client";

import React, { Suspense, useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Volume2, RotateCcw, Headphones, CheckCircle2, Eye } from "lucide-react";
import { getAllStories, getAllVocabs, POS_LABELS } from "@/lib/dataset";
import { playVocabAudio } from "@/lib/audio";
import { previewIntervals } from "@/lib/srs";
import { useStudy } from "@/context/StudyContext";
import { VocabDetailCard } from "@/components/VocabDetailCard";
import type { SrsRating, VocabItem } from "@/types/vocab";

function FlashcardsInner() {
  const searchParams = useSearchParams();
  const initialStory = searchParams.get("story") ?? "all";
  const initialFilter = searchParams.get("filter") ?? "all";

  const stories = getAllStories();
  const allVocabs = getAllVocabs();
  const { progressMap, dueVocabIds, mistakeVocabIds, reviewWord } = useStudy();

  const [storyFilter, setStoryFilter] = useState<string>(initialStory);
  const [deckFilter, setDeckFilter] = useState<string>(initialFilter);
  const [listeningOnly, setListeningOnly] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [sessionDone, setSessionDone] = useState(0);

  const deck: VocabItem[] = useMemo(() => {
    let list = allVocabs;
    if (storyFilter !== "all") {
      const sNum = Number(storyFilter);
      list = list.filter((v) => v.story_number === sNum);
    }
    if (deckFilter === "due") {
      const set = new Set(dueVocabIds);
      list = list.filter((v) => set.has(v.id));
    } else if (deckFilter === "mistakes") {
      const set = new Set(mistakeVocabIds);
      list = list.filter((v) => set.has(v.id));
    } else if (deckFilter === "new") {
      list = list.filter((v) => !progressMap[v.id] || progressMap[v.id].status === "new");
    }
    return list;
  }, [allVocabs, storyFilter, deckFilter, dueVocabIds, mistakeVocabIds, progressMap]);

  const currentCard = deck[cursor % Math.max(1, deck.length)];

  useEffect(() => {
    setCursor(0);
    setFlipped(false);
  }, [storyFilter, deckFilter]);

  useEffect(() => {
    if (autoPlay && currentCard) {
      playVocabAudio(currentCard.audio_us_path, currentCard.word, "us");
    }
  }, [autoPlay, currentCard?.id]);

  const handleRate = useCallback(
    async (rating: SrsRating) => {
      if (!currentCard) return;
      await reviewWord(currentCard.id, rating, "flashcard");
      setSessionDone((n) => n + 1);
      setFlipped(false);
      setCursor((c) => (c + 1 < deck.length ? c + 1 : 0));
    },
    [currentCard, deck.length, reviewWord]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key.toLowerCase() === "r" && currentCard) {
        playVocabAudio(currentCard.audio_us_path, currentCard.word, "us");
      } else if (flipped) {
        if (e.key === "1") handleRate("again");
        else if (e.key === "2") handleRate("hard");
        else if (e.key === "3") handleRate("good");
        else if (e.key === "4") handleRate("easy");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, currentCard, handleRate]);

  const intervals = currentCard
    ? previewIntervals(progressMap[currentCard.id], currentCard.id)
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-7">
      {/* Clean Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200/80 pb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
            Flashcard SRS
          </h1>
          <p className="mt-1.5 text-[15px] text-zinc-500">
            Ôn tập ngắt quãng thông minh để ghi nhớ từ vựng và cặp Paraphrase dài hạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-medium transition ${
              autoPlay
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            <Volume2 className="h-4 w-4" />
            {autoPlay ? "Tự phát âm: Bật" : "Tự phát âm: Tắt"}
          </button>

          <button
            type="button"
            onClick={() => setListeningOnly((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-medium transition ${
              listeningOnly
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            <Headphones className="h-4 w-4" />
            {listeningOnly ? "Chỉ nghe: Bật" : "Chế độ chỉ nghe"}
          </button>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-subtle">
        <select
          value={deckFilter}
          onChange={(e) => setDeckFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-[13px] font-medium text-zinc-800 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Tất cả từ ({allVocabs.length})</option>
          <option value="due">Đến hạn ôn ({dueVocabIds.length})</option>
          <option value="new">Từ chưa học</option>
          <option value="mistakes">Sổ từ hay sai ({mistakeVocabIds.length})</option>
        </select>

        <select
          value={storyFilter}
          onChange={(e) => setStoryFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-[13px] font-medium text-zinc-800 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Tất cả 20 câu chuyện</option>
          {stories.map((s) => (
            <option key={s.story_number} value={String(s.story_number)}>
              Truyện {s.story_number}: {s.title}
            </option>
          ))}
        </select>

        <div className="ml-auto text-[13px] text-zinc-500">
          <span className="font-semibold text-zinc-900">{deck.length}</span> thẻ · Đã ôn{" "}
          <span className="font-semibold text-blue-600">{sessionDone}</span>
        </div>
      </div>

      {/* Main Flashcard */}
      {!currentCard ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-14 text-center shadow-subtle">
          <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-500" />
          <h2 className="mt-4 font-display text-lg font-bold text-zinc-900">
            Không còn thẻ nào trong bộ lọc này
          </h2>
          <p className="mt-1.5 text-sm text-zinc-500">
            Bạn có thể chuyển sang bộ 509 từ hoặc chọn một câu chuyện khác để học tiếp.
          </p>
          <button
            type="button"
            onClick={() => {
              setDeckFilter("all");
              setStoryFilter("all");
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-zinc-800"
          >
            <RotateCcw className="h-4 w-4" /> Mở bộ 509 từ
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-card sm:p-10">
            {!flipped ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
                <span className="mb-5 text-xs font-medium text-zinc-400">
                  Truyện {currentCard.story_number} · Thẻ {(cursor % deck.length) + 1} /{" "}
                  {deck.length}
                </span>

                {listeningOnly ? (
                  <div className="space-y-5">
                    <p className="text-[15px] text-zinc-500">
                      Nghe phát âm và tự nhớ mặt chữ, nghĩa tiếng Việt cùng từ đồng nghĩa
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          playVocabAudio(currentCard.audio_us_path, currentCard.word, "us")
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-subtle transition hover:bg-blue-700"
                      >
                        <Volume2 className="h-4 w-4" /> Nghe giọng Mỹ (US)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          playVocabAudio(currentCard.audio_uk_path, currentCard.word, "uk")
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50"
                      >
                        <Volume2 className="h-4 w-4 text-zinc-500" /> Nghe giọng Anh (UK)
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="font-display text-4xl font-bold tracking-normal text-zinc-900 sm:text-[44px]">
                      {currentCard.word}
                    </h2>
                    <div className="mt-4 flex items-center gap-3">
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-xs font-medium ${
                          POS_LABELS[currentCard.pos]?.color ?? "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {POS_LABELS[currentCard.pos]?.label ?? currentCard.pos}
                      </span>
                      <span className="font-mono text-sm tracking-wide text-zinc-500">
                        {currentCard.ipa_us}
                      </span>
                    </div>

                    <div className="mt-7 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          playVocabAudio(currentCard.audio_us_path, currentCard.word, "us")
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-[13px] font-medium text-zinc-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Volume2 className="h-4 w-4 text-blue-600" /> Phát âm US
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          playVocabAudio(currentCard.audio_uk_path, currentCard.word, "uk")
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-[13px] font-medium text-zinc-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Volume2 className="h-4 w-4 text-zinc-500" /> Phát âm UK
                      </button>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="mt-10 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-7 py-3 text-sm font-semibold text-white shadow-subtle transition hover:bg-zinc-800"
                >
                  <Eye className="h-4 w-4" /> Lật thẻ xem đáp án
                </button>
              </div>
            ) : (
              <div>
                <VocabDetailCard vocab={currentCard} />

                {intervals && (
                  <div className="mt-8 grid grid-cols-2 gap-3 border-t border-zinc-100 pt-6 sm:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => handleRate("again")}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-3.5 text-center transition hover:border-rose-300 hover:bg-rose-50/70"
                    >
                      <div className="text-[13px] font-bold text-rose-600">1 · Quên</div>
                      <div className="mt-1 text-xs text-zinc-500">{intervals.again} ngày</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate("hard")}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-3.5 text-center transition hover:border-amber-300 hover:bg-amber-50/70"
                    >
                      <div className="text-[13px] font-bold text-amber-700">2 · Khó</div>
                      <div className="mt-1 text-xs text-zinc-500">{intervals.hard} ngày</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate("good")}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-3.5 text-center transition hover:border-emerald-300 hover:bg-emerald-50/70"
                    >
                      <div className="text-[13px] font-bold text-emerald-700">3 · Tốt</div>
                      <div className="mt-1 text-xs text-zinc-500">{intervals.good} ngày</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate("easy")}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-3.5 text-center transition hover:border-blue-300 hover:bg-blue-50/70"
                    >
                      <div className="text-[13px] font-bold text-blue-700">4 · Dễ</div>
                      <div className="mt-1 text-xs text-zinc-500">{intervals.easy} ngày</div>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="text-center text-xs text-zinc-400">
            Mẹo nhanh: Nhấn <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px]">Space</kbd> để lật thẻ ·{" "}
            <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px]">R</kbd> để nghe phát âm ·{" "}
            <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px]">1–4</kbd> để chấm mức độ nhớ
          </p>
        </>
      )}
    </div>
  );
}

export default function FlashcardsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-zinc-500">Đang tải...</div>}>
      <FlashcardsInner />
    </Suspense>
  );
}
