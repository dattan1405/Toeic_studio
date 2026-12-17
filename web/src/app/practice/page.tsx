"use client";

import React, { Suspense, useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRightLeft,
  Headphones,
  FileText,
  Volume2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { getAllStories, getAllVocabs } from "@/lib/dataset";
import { playVocabAudio } from "@/lib/audio";
import { useStudy } from "@/context/StudyContext";
import { SelectDropdown } from "@/components/SelectDropdown";
import type { SynonymItem, VocabItem } from "@/types/vocab";

type DrillMode = "synonym" | "listening" | "part5";

interface QuizQuestion {
  vocab: VocabItem;
  prompt: string;
  subPrompt?: string;
  correctOption: string;
  correctMeta?: SynonymItem;
  options: { label: string; sub?: string; value: string }[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function maskWordInSentence(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`\\b${escaped}[a-z]*\\b`, "i");
  if (regex.test(sentence)) {
    return sentence.replace(regex, "________");
  }
  return `${sentence} (________)`;
}

function pickRandomSample<T>(arr: T[], k: number): T[] {
  const n = arr.length;
  if (k >= n) return shuffle(arr);
  const copy = [...arr];
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(Math.random() * (n - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, k);
}

function buildQuestions(
  pool: VocabItem[],
  allVocabs: VocabItem[],
  mode: DrillMode,
  count = 10
): QuizQuestion[] {
  const eligible = mode === "synonym" ? pool.filter((v) => v.synonyms.length > 0) : pool;
  const synonymPool =
    mode === "synonym" ? allVocabs.filter((v) => v.synonyms.length > 0) : allVocabs;
  const picked = pickRandomSample(eligible, Math.min(count, eligible.length));

  const vocabsByPos = new Map<string, VocabItem[]>();
  if (mode === "part5") {
    for (const item of allVocabs) {
      const list = vocabsByPos.get(item.pos);
      if (list) list.push(item);
      else vocabsByPos.set(item.pos, [item]);
    }
  }

  return picked.map((v) => {
    const targetKey = v.word.toLowerCase();

    if (mode === "synonym") {
      const targetSyn = v.synonyms[0];
      const targetSynLower = targetSyn.word.toLowerCase();
      const wrongSyns: { label: string; sub: string; value: string }[] = [];
      const seenWords = new Set<string>([targetKey]);

      for (const d of pickRandomSample(synonymPool, Math.min(24, synonymPool.length))) {
        if (wrongSyns.length >= 3) break;
        const key = d.word.toLowerCase();
        if (seenWords.has(key)) continue;
        seenWords.add(key);

        const candidate = d.synonyms[0];
        if (
          candidate &&
          candidate.word.toLowerCase() !== targetSynLower &&
          !wrongSyns.some((w) => w.value === candidate.word)
        ) {
          wrongSyns.push({
            label: `${candidate.word} (${candidate.pos})`,
            sub: candidate.ipa,
            value: candidate.word,
          });
        }
      }
      const options = shuffle([
        {
          label: `${targetSyn.word} (${targetSyn.pos})`,
          sub: targetSyn.ipa,
          value: targetSyn.word,
        },
        ...wrongSyns,
      ]);

      return {
        vocab: v,
        prompt: v.word,
        subPrompt: `${v.pos} · ${v.ipa_us} · "${v.meaning_vi}"`,
        correctOption: targetSyn.word,
        correctMeta: targetSyn,
        options,
      };
    }

    if (mode === "listening") {
      const seenWords = new Set<string>([targetKey]);
      const distractors: VocabItem[] = [];
      for (const d of pickRandomSample(allVocabs, Math.min(12, allVocabs.length))) {
        if (distractors.length >= 3) break;
        const key = d.word.toLowerCase();
        if (!seenWords.has(key)) {
          seenWords.add(key);
          distractors.push(d);
        }
      }

      const wrongMeaning = distractors.map((d) => ({
        label: d.meaning_vi,
        sub: `${d.word} (${d.pos})`,
        value: d.word,
      }));
      const options = shuffle([
        { label: v.meaning_vi, sub: `${v.word} (${v.pos})`, value: v.word },
        ...wrongMeaning,
      ]);

      return {
        vocab: v,
        prompt: "Bấm nút nghe phát âm và chọn nghĩa tiếng Việt đúng",
        correctOption: v.word,
        options,
      };
    }

    const seenWords = new Set<string>([targetKey]);
    const samePosPool = vocabsByPos.get(v.pos) ?? [];
    const chosenDistractors: VocabItem[] = [];

    for (const d of pickRandomSample(samePosPool, Math.min(10, samePosPool.length))) {
      if (chosenDistractors.length >= 3) break;
      const key = d.word.toLowerCase();
      if (!seenWords.has(key)) {
        seenWords.add(key);
        chosenDistractors.push(d);
      }
    }
    if (chosenDistractors.length < 3) {
      for (const d of pickRandomSample(allVocabs, Math.min(12, allVocabs.length))) {
        if (chosenDistractors.length >= 3) break;
        const key = d.word.toLowerCase();
        if (!seenWords.has(key)) {
          seenWords.add(key);
          chosenDistractors.push(d);
        }
      }
    }

    const options = shuffle([
      { label: v.word, sub: v.pos, value: v.word },
      ...chosenDistractors.map((d) => ({ label: d.word, sub: d.pos, value: d.word })),
    ]);

    return {
      vocab: v,
      prompt: maskWordInSentence(v.example_en, v.word),
      subPrompt: v.example_vi,
      correctOption: v.word,
      options,
    };
  });
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

function PracticeInner() {
  const searchParams = useSearchParams();
  const initialStory = searchParams.get("story") ?? "all";

  const stories = getAllStories();
  const allVocabs = getAllVocabs();
  const { reviewWord } = useStudy();

  const [mode, setMode] = useState<DrillMode>("synonym");
  const [storyFilter, setStoryFilter] = useState<string>(initialStory);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const storyOptions = useMemo(
    () => [
      { value: "all", label: "Toàn bộ 20 câu chuyện" },
      ...stories.map((s) => ({
        value: String(s.story_number),
        label: `Truyện ${s.story_number}: ${s.title}`,
      })),
    ],
    [stories]
  );

  const pool = useMemo(() => {
    if (storyFilter === "all") return allVocabs;
    return allVocabs.filter((v) => v.story_number === Number(storyFilter));
  }, [allVocabs, storyFilter]);

  const startNewQuiz = useCallback(() => {
    const qs = buildQuestions(pool, allVocabs, mode, 10);
    setQuestions(qs);
    setQIdx(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  }, [pool, allVocabs, mode]);

  useEffect(() => {
    startNewQuiz();
  }, [startNewQuiz]);

  const currentQ = questions[qIdx];

  async function handleAnswer(val: string) {
    if (selected || !currentQ) return;
    setSelected(val);
    const isCorrect = val === currentQ.correctOption;
    if (isCorrect) setScore((s) => s + 1);
    await reviewWord(currentQ.vocab.id, isCorrect ? "good" : "again", mode);
  }

  function handleNext() {
    if (qIdx + 1 >= questions.length) {
      setFinished(true);
    } else {
      setQIdx((i) => i + 1);
      setSelected(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 sm:space-y-7">
      {/* Header */}
      <header className="border-b border-zinc-200/80 pb-5 sm:pb-6">
        <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
          Luyện Đề TOEIC
        </h1>
        <p className="mt-1.5 text-sm text-zinc-500 sm:text-[15px]">
          Các câu trả lời sai sẽ tự động lưu vào Sổ từ hay sai và lên lịch ôn SRS.
        </p>
      </header>

      {/* Segmented Control + Story Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3 shadow-subtle md:flex-row md:items-center md:justify-between">
        <div className="grid w-full grid-cols-3 gap-1 rounded-xl bg-zinc-100 p-1 md:inline-flex md:w-auto">
          <button
            type="button"
            onClick={() => setMode("synonym")}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11.5px] font-semibold transition sm:gap-2 sm:px-3.5 sm:text-[13px] ${
              mode === "synonym"
                ? "bg-white text-zinc-900 shadow-subtle"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <ArrowRightLeft className="hidden h-3.5 w-3.5 shrink-0 text-blue-600 sm:block sm:h-4 sm:w-4" />
            <span>Đồng nghĩa</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("listening")}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11.5px] font-semibold transition sm:gap-2 sm:px-3.5 sm:text-[13px] ${
              mode === "listening"
                ? "bg-white text-zinc-900 shadow-subtle"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Headphones className="hidden h-3.5 w-3.5 shrink-0 text-blue-600 sm:block sm:h-4 sm:w-4" />
            <span>Nghe hiểu</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("part5")}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11.5px] font-semibold transition sm:gap-2 sm:px-3.5 sm:text-[13px] ${
              mode === "part5"
                ? "bg-white text-zinc-900 shadow-subtle"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <FileText className="hidden h-3.5 w-3.5 shrink-0 text-blue-600 sm:block sm:h-4 sm:w-4" />
            <span>Part 5</span>
          </button>
        </div>

        <SelectDropdown
          value={storyFilter}
          onChange={setStoryFilter}
          options={storyOptions}
          ariaLabel="Lọc theo câu chuyện"
          menuAlign="right"
          className="w-full md:w-64"
        />
      </div>

      {/* Quiz Card */}
      {finished ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 text-center shadow-card sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900 font-display text-2xl font-bold text-white">
            {score}/{questions.length}
          </div>
          <h2 className="mt-5 font-display text-xl font-bold text-zinc-900">
            {score >= 8
              ? "Xuất sắc! Phản xạ TOEIC của bạn rất vững."
              : score >= 5
              ? "Khá tốt! Hãy ôn lại các từ vừa sai để nhớ chắc hơn."
              : "Nên đọc lại câu chuyện trước rồi thử làm lại nhé."}
          </h2>
          <button
            type="button"
            onClick={startNewQuiz}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            <RotateCcw className="h-4 w-4" /> Làm bộ 10 câu mới
          </button>
        </div>
      ) : currentQ ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card sm:p-9">
          {/* Progress bar */}
          <div className="mb-5 sm:mb-6">
            <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>
                Câu {qIdx + 1} / {questions.length}
              </span>
              <span className="font-semibold text-emerald-600">Đúng {score} câu</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${((qIdx + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Prompt */}
          <div className="mb-6 rounded-2xl border border-zinc-100 bg-zinc-50/70 p-5 text-center sm:mb-7 sm:p-8">
            {mode === "synonym" && (
              <>
                <div className="text-xs font-medium text-zinc-500">
                  Chọn từ đồng nghĩa / Paraphrase TOEIC phù hợp nhất
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                  <span className="break-words font-display text-2xl font-bold text-zinc-900 sm:text-[34px]">
                    {currentQ.prompt}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      playVocabAudio(currentQ.vocab.audio_us_path, currentQ.vocab.word, "us")
                    }
                    className="rounded-xl border border-zinc-200 bg-white p-2.5 text-blue-600 transition hover:bg-blue-50"
                    title="Nghe phát âm US"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2.5 text-[13px] text-zinc-500 sm:text-[13.5px]">
                  {currentQ.subPrompt}
                </div>
              </>
            )}

            {mode === "listening" && (
              <div className="space-y-5">
                <div className="text-sm font-medium text-zinc-600 sm:text-[15px]">
                  {currentQ.prompt}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      playVocabAudio(currentQ.vocab.audio_us_path, currentQ.vocab.word, "us")
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-blue-700 sm:px-5 sm:py-3"
                  >
                    <Volume2 className="h-4 w-4" /> Nghe giọng Mỹ (US)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playVocabAudio(currentQ.vocab.audio_uk_path, currentQ.vocab.word, "uk")
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-zinc-800 transition hover:bg-zinc-50 sm:px-5 sm:py-3"
                  >
                    <Volume2 className="h-4 w-4 text-zinc-500" /> Nghe giọng Anh (UK)
                  </button>
                </div>
              </div>
            )}

            {mode === "part5" && (
              <div className="space-y-3 text-left">
                <div className="text-xs font-medium text-zinc-400">
                  Điền từ thích hợp vào chỗ trống
                </div>
                <p className="text-base font-semibold leading-[1.85] text-zinc-900 sm:text-[17.5px] sm:leading-[1.9]">
                  {currentQ.prompt}
                </p>
                {selected && (
                  <p className="pt-1 text-sm leading-relaxed text-zinc-500">{currentQ.subPrompt}</p>
                )}
              </div>
            )}
          </div>

          {/* Options */}
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-3.5">
            {currentQ.options.map((opt, idx) => {
              const isPicked = selected === opt.value;
              const isCorrect = opt.value === currentQ.correctOption;

              let btnStyle =
                "border-zinc-200 bg-white text-zinc-900 hover:border-blue-400 hover:bg-blue-50/30";
              if (selected) {
                if (isCorrect) {
                  btnStyle = "border-emerald-500 bg-emerald-50/70 text-emerald-950";
                } else if (isPicked) {
                  btnStyle = "border-rose-400 bg-rose-50/70 text-rose-950";
                } else {
                  btnStyle = "border-zinc-100 bg-zinc-50/50 text-zinc-400";
                }
              }

              return (
                <button
                  key={`${qIdx}-${idx}-${opt.value}`}
                  type="button"
                  disabled={Boolean(selected)}
                  onClick={() => handleAnswer(opt.value)}
                  className={`flex min-w-0 items-center justify-between gap-3 rounded-xl border px-3.5 py-3.5 text-left transition sm:gap-3.5 sm:px-4 sm:py-4 ${btnStyle}`}
                >
                  <div className="flex min-w-0 items-start gap-3 sm:gap-3.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-500">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <div className="min-w-0">
                      <div className="break-words text-[14.5px] font-semibold leading-snug sm:text-[15px]">
                        {opt.label}
                      </div>
                      {opt.sub && (selected || mode !== "listening") && (
                        <div className="mt-1 truncate font-mono text-xs tracking-wide text-zinc-400">
                          {opt.sub}
                        </div>
                      )}
                    </div>
                  </div>
                  {selected && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  )}
                  {selected && isPicked && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback */}
          {selected && (
            <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
              <div className="min-w-0 space-y-1.5 text-[13.5px] leading-relaxed text-zinc-600">
                <div className="text-[15px] font-bold text-zinc-900">
                  {currentQ.vocab.word}{" "}
                  <span className="font-normal text-zinc-500">({currentQ.vocab.pos})</span>{" "}
                  <span className="font-mono text-xs font-normal text-zinc-400">
                    {currentQ.vocab.ipa_us}
                  </span>{" "}
                  — <span className="text-blue-600">{currentQ.vocab.meaning_vi}</span>
                </div>
                {currentQ.correctMeta && (
                  <div className="text-zinc-700">
                    <strong>Ghi chú Paraphrase:</strong> {currentQ.correctMeta.paraphrase_note}
                  </div>
                )}
                <div className="text-zinc-500">Ví dụ: {currentQ.vocab.example_en}</div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-zinc-800 sm:w-auto"
              >
                {qIdx + 1 >= questions.length ? "Xem kết quả" : "Câu tiếp theo"}{" "}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-zinc-500">Đang tạo bài...</div>}>
      <PracticeInner />
    </Suspense>
  );
}
