"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Layers,
  Target,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { getStoryByNumber } from "@/lib/dataset";
import { useStudy } from "@/context/StudyContext";
import { VocabDetailCard } from "@/components/VocabDetailCard";
import type { VocabItem } from "@/types/vocab";

type Token =
  | { type: "text"; value: string }
  | { type: "vocab"; wordRaw: string; index: number };

function tokenizeStory(contentMarked: string): Token[] {
  const tokens: Token[] = [];
  const regex = /\{\{([^|{}]+)\|(\d+)\}\}/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(contentMarked)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ type: "text", value: contentMarked.slice(lastIdx, match.index) });
    }
    tokens.push({
      type: "vocab",
      wordRaw: match[1],
      index: Number(match[2]),
    });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < contentMarked.length) {
    tokens.push({ type: "text", value: contentMarked.slice(lastIdx) });
  }
  return tokens;
}

export default function StoryDetailPage() {
  const params = useParams();
  const storyNum = Number(params.id);
  const story = getStoryByNumber(storyNum);
  const { progressMap, reviewWord } = useStudy();

  const [selectedVocab, setSelectedVocab] = useState<VocabItem | null>(
    story?.vocabs[0] ?? null
  );
  const [hideWords, setHideWords] = useState(false);
  const [revealedSet, setRevealedSet] = useState<Set<number>>(new Set());
  const [showWordList, setShowWordList] = useState(false);

  const vocabByIndex = useMemo(() => {
    const map = new Map<number, VocabItem>();
    story?.vocabs.forEach((v) => map.set(v.index, v));
    return map;
  }, [story]);

  const paragraphs = useMemo(() => {
    if (!story) return [];
    return story.content_marked.split(/\n\n+/).map((p) => tokenizeStory(p));
  }, [story]);

  if (!story) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center">
        <p className="text-sm text-zinc-500">Không tìm thấy câu chuyện này.</p>
        <Link href="/stories" className="mt-4 inline-block text-sm font-semibold text-blue-600">
          ← Quay lại 20 câu chuyện
        </Link>
      </div>
    );
  }

  function handleSelectVocab(v: VocabItem) {
    setSelectedVocab(v);
    if (hideWords) {
      setRevealedSet((prev) => new Set(prev).add(v.index));
    }
  }

  return (
    <div className="space-y-8">
      {/* Clean Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200/80 pb-6">
        <div>
          <Link
            href="/stories"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-500 transition hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" /> Danh sách 20 câu chuyện
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-zinc-900 sm:text-[28px]">
            Câu chuyện {story.story_number}: {story.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setHideWords(!hideWords);
              setRevealedSet(new Set());
            }}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] font-medium transition ${
              hideWords
                ? "border-blue-300 bg-blue-50 text-blue-700"
                : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            {hideWords ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            {hideWords ? "Hiện lại từ" : "Ẩn từ tự kiểm tra"}
          </button>

          <Link
            href={`/flashcards?story=${story.story_number}`}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-zinc-800"
          >
            <Layers className="h-4 w-4" />
            Flashcard
          </Link>

          <Link
            href={`/practice?story=${story.story_number}`}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-zinc-800 transition hover:bg-zinc-50"
          >
            <Target className="h-4 w-4 text-blue-600" />
            Luyện đề
          </Link>
        </div>
      </header>

      {/* Editorial Reading Split View */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <section className="space-y-6 lg:col-span-7">
          {/* Book-like Story Card */}
          <article className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-subtle sm:p-10">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4 text-[13px] text-zinc-500">
              <span>Chạm vào từ in màu để xem chi tiết ở khung bên phải</span>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-500" /> Chưa học
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" /> Đang ôn
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Đã thuộc
                </span>
              </div>
            </div>

            <div className="space-y-6 text-[17.5px] leading-[2.3] tracking-[0.012em] text-zinc-800">
              {paragraphs.map((tokens, pIdx) => (
                <p key={pIdx}>
                  {tokens.map((tok, tIdx) => {
                    if (tok.type === "text") {
                      return <React.Fragment key={tIdx}>{tok.value}</React.Fragment>;
                    }
                    const vocab = vocabByIndex.get(tok.index);
                    if (!vocab) return <span key={tIdx}>{tok.wordRaw}</span>;

                    const status = progressMap[vocab.id]?.status ?? "new";
                    const isSelected = selectedVocab?.id === vocab.id;
                    const isHidden = hideWords && !revealedSet.has(vocab.index);

                    const chipStyle =
                      status === "mastered"
                        ? "bg-emerald-50/90 text-emerald-800 hover:bg-emerald-100/80"
                        : status === "learning" || status === "review"
                        ? "bg-amber-50/90 text-amber-900 hover:bg-amber-100/80"
                        : "bg-blue-50/85 text-blue-700 hover:bg-blue-100/80";

                    return (
                      <button
                        key={tIdx}
                        type="button"
                        onClick={() => handleSelectVocab(vocab)}
                        className={`mx-1 inline-flex items-baseline rounded-lg px-2 py-0.5 font-semibold leading-normal transition ${chipStyle} ${
                          isSelected ? "ring-2 ring-blue-600 ring-offset-1" : ""
                        }`}
                      >
                        {isHidden ? `[${vocab.meaning_pdf}]` : tok.wordRaw}
                      </button>
                    );
                  })}
                </p>
              ))}
            </div>
          </article>

          {/* Collapsible Word List (keeps reading area calm & uncluttered) */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-subtle">
            <button
              type="button"
              onClick={() => setShowWordList((v) => !v)}
              className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50/60 rounded-2xl"
            >
              <span>Danh sách {story.vocab_count} từ vựng trong câu chuyện</span>
              {showWordList ? (
                <ChevronUp className="h-4 w-4 text-zinc-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              )}
            </button>

            {showWordList && (
              <div className="grid gap-2.5 border-t border-zinc-100 p-5 sm:grid-cols-2">
                {story.vocabs.map((v) => {
                  const isSelected = selectedVocab?.id === v.id;
                  const status = progressMap[v.id]?.status ?? "new";
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVocab(v)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                        isSelected
                          ? "border-blue-500 bg-blue-50/50"
                          : "border-zinc-100 hover:border-zinc-300 hover:bg-zinc-50/70"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-[14.5px] font-semibold text-zinc-900">
                          {v.index}. {v.word}
                        </div>
                        <div className="mt-0.5 truncate text-[13px] text-zinc-500">
                          {v.meaning_vi}
                        </div>
                      </div>
                      {status === "mastered" && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center justify-between pt-1">
            {storyNum > 1 ? (
              <Link
                href={`/stories/${storyNum - 1}`}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-zinc-700 transition hover:bg-zinc-50"
              >
                <ArrowLeft className="h-4 w-4" /> Câu chuyện {storyNum - 1}
              </Link>
            ) : (
              <div />
            )}
            {storyNum < 20 && (
              <Link
                href={`/stories/${storyNum + 1}`}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-zinc-800"
              >
                Câu chuyện {storyNum + 1} <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>

        {/* Sticky Vocab Inspector */}
        <aside className="lg:col-span-5">
          <div className="sticky top-6 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-card sm:p-7">
            {selectedVocab ? (
              <>
                <VocabDetailCard vocab={selectedVocab} compact />
                <div className="mt-6 flex items-center gap-3 border-t border-zinc-100 pt-5">
                  <button
                    type="button"
                    onClick={() => reviewWord(selectedVocab.id, "again", "story")}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-2.5 text-[13px] font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <RotateCcw className="h-4 w-4" /> Cần ôn lại
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewWord(selectedVocab.id, "good", "story")}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-[13px] font-semibold text-white transition hover:bg-zinc-800"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Đã nhớ từ này
                  </button>
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-500">Chọn một từ trong câu chuyện để xem chi tiết.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
