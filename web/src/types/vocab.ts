export type PartOfSpeech =
  | "n"
  | "v"
  | "adj"
  | "adv"
  | "phrase"
  | "prep"
  | "conj"
  | "pron"
  | string;

export interface SynonymItem {
  word: string;
  pos: PartOfSpeech;
  ipa: string;
  meaning_vi: string;
  paraphrase_note: string;
  toeic_frequency: "very_high" | "high" | string;
}

export interface WordFamilyItem {
  word: string;
  pos: PartOfSpeech;
  meaning_vi: string;
}

export interface VocabItem {
  id: number; // 1..509 (matches Supabase seed.sql id)
  story_number: number;
  index: number; // 1..N within story
  slug: string;
  word: string;
  word_raw: string;
  ipa_us: string;
  ipa_uk: string;
  pos: PartOfSpeech;
  meaning_vi: string;
  meaning_pdf: string;
  synonyms: SynonymItem[];
  word_family: WordFamilyItem[];
  collocations: string[];
  example_en: string;
  example_vi: string;
  audio_us_path: string;
  audio_uk_path: string;
  example_audio_path: string;
}

export interface Story {
  story_number: number;
  title: string;
  content_marked: string;
  vocab_count: number;
  vocabs: VocabItem[];
}

export type VocabStatus = "new" | "learning" | "review" | "mastered";

export interface UserVocabProgress {
  vocab_id: number;
  status: VocabStatus;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string; // ISO string
  wrong_count: number;
  correct_count: number;
  last_reviewed_at: string | null;
}

export type SrsRating = "again" | "hard" | "good" | "easy";
export type PracticeMode = "story" | "flashcard" | "synonym" | "listening" | "part5";

export interface UserStats {
  displayName: string;
  dailyGoal: number;
  streakCount: number;
  lastStudyDate: string | null;
  todayReviewed: number;
}

export interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  streak_count: number;
  last_study_date: string | null;
  mastered_count: number;
  studied_count: number;
}
