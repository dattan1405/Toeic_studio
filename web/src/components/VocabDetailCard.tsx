"use client";

import React from "react";
import { Volume2 } from "lucide-react";
import { playVocabAudio } from "@/lib/audio";
import { POS_LABELS } from "@/lib/dataset";
import type { VocabItem } from "@/types/vocab";

interface VocabDetailCardProps {
  vocab: VocabItem;
  compact?: boolean;
}

export function VocabDetailCard({ vocab, compact = false }: VocabDetailCardProps) {
  const posMeta = POS_LABELS[vocab.pos] ?? {
    label: vocab.pos,
    color: "bg-zinc-100 text-zinc-700 border-zinc-200/80",
  };

  return (
    <div className="space-y-6">
      {/* 1. Header: Word, POS, Meaning, US/UK Audio */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
            <h3 className="break-words font-display text-2xl font-bold tracking-normal text-zinc-900 sm:text-[26px]">
              {vocab.word}
            </h3>
            <span
              className={`shrink-0 rounded-lg border px-2.5 py-0.5 text-xs font-medium ${posMeta.color}`}
            >
              {posMeta.label}
            </span>
          </div>
          <span className="shrink-0 text-xs text-zinc-400">
            Truyện {vocab.story_number} · #{vocab.index}
          </span>
        </div>

        <p className="mt-2.5 text-[16px] font-semibold leading-relaxed text-blue-600 sm:text-[17px]">
          {vocab.meaning_vi}
        </p>

        {/* Pronunciation pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => playVocabAudio(vocab.audio_us_path, vocab.word, "us")}
            className="inline-flex max-w-full items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-[13px] font-medium text-zinc-700 transition hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 sm:px-3.5"
          >
            <Volume2 className="h-4 w-4 shrink-0 text-blue-600" />
            <span className="shrink-0 font-semibold">US</span>
            <span className="truncate font-mono text-[12px] tracking-wide text-zinc-500 sm:text-[12.5px]">
              {vocab.ipa_us}
            </span>
          </button>

          <button
            type="button"
            onClick={() => playVocabAudio(vocab.audio_uk_path, vocab.word, "uk")}
            className="inline-flex max-w-full items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-[13px] font-medium text-zinc-700 transition hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 sm:px-3.5"
          >
            <Volume2 className="h-4 w-4 shrink-0 text-zinc-500" />
            <span className="shrink-0 font-semibold">UK</span>
            <span className="truncate font-mono text-[12px] tracking-wide text-zinc-500 sm:text-[12.5px]">
              {vocab.ipa_uk}
            </span>
          </button>
        </div>
      </div>

      {/* 2. TOEIC Example Sentence ( Clean Editorial Left Accent ) */}
      <div className="border-t border-zinc-100 pt-5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-500">Ví dụ ngữ cảnh TOEIC</span>
          <button
            type="button"
            onClick={() => playVocabAudio(vocab.example_audio_path, vocab.example_en, "us")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-blue-300 hover:text-blue-700"
          >
            <Volume2 className="h-3.5 w-3.5 text-blue-600" />
            Nghe câu
          </button>
        </div>
        <div className="border-l-2 border-blue-500 pl-3.5">
          <p className="text-[14.5px] font-medium leading-relaxed text-zinc-900">
            {vocab.example_en}
          </p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-zinc-500">{vocab.example_vi}</p>
        </div>
      </div>

      {/* 3. TOEIC Synonyms & Paraphrases */}
      {vocab.synonyms.length > 0 && (
        <div className="border-t border-zinc-100 pt-5">
          <div className="mb-3 text-xs font-semibold text-zinc-500">
            Từ đồng nghĩa · Paraphrase đề TOEIC mới
          </div>
          <div className="space-y-2.5">
            {vocab.synonyms.map((syn, idx) => (
              <div
                key={`${syn.word}-${idx}`}
                className="rounded-xl bg-zinc-50/90 px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-display text-[15px] font-bold text-zinc-900">
                      {syn.word}
                    </span>
                    <span className="text-xs font-medium text-zinc-500">({syn.pos})</span>
                    <span className="font-mono text-xs tracking-wide text-zinc-400">
                      {syn.ipa}
                    </span>
                  </div>
                  {syn.toeic_frequency === "very_high" && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      Rất hay gặp
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600">
                  <span className="font-medium text-zinc-800">{syn.meaning_vi}</span> —{" "}
                  {syn.paraphrase_note}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Word Family & Collocations (Stacked in narrow sidebar, 2-col in wide views) */}
      {(vocab.word_family.length > 0 || vocab.collocations.length > 0) && (
        <div
          className={`grid gap-5 border-t border-zinc-100 pt-5 ${
            compact ? "grid-cols-1" : "sm:grid-cols-2"
          }`}
        >
          {vocab.word_family.length > 0 && (
            <div>
              <div className="mb-2.5 text-xs font-semibold text-zinc-500">
                Gia đình từ (Part 5)
              </div>
              <ul className="space-y-2 text-[13.5px] leading-relaxed text-zinc-600">
                {vocab.word_family.map((wf, i) => (
                  <li key={i}>
                    <span className="font-semibold text-zinc-900">{wf.word}</span>{" "}
                    <span className="text-xs text-zinc-400">({wf.pos})</span> — {wf.meaning_vi}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {vocab.collocations.length > 0 && (
            <div>
              <div className="mb-2.5 text-xs font-semibold text-zinc-500">
                Cụm từ hay gặp
              </div>
              <ul className="space-y-2 text-[13.5px] leading-relaxed text-zinc-600">
                {vocab.collocations.map((col, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                    <span>{col}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
