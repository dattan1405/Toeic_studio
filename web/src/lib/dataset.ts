import rawDataset from "@/data/toeic_dataset.json";
import type { Story, VocabItem } from "@/types/vocab";

type RawStory = Omit<Story, "vocabs"> & {
  vocabs: Omit<VocabItem, "id" | "story_number">[];
};

let cachedStories: Story[] | null = null;
let cachedVocabs: VocabItem[] | null = null;

function initData() {
  if (cachedStories && cachedVocabs) return;
  let globalId = 0;
  const stories: Story[] = [];
  const vocabs: VocabItem[] = [];

  for (const rs of rawDataset as RawStory[]) {
    const storyVocabs: VocabItem[] = rs.vocabs.map((rv) => {
      globalId += 1;
      const item: VocabItem = {
        ...rv,
        id: globalId,
        story_number: rs.story_number,
      };
      vocabs.push(item);
      return item;
    });

    stories.push({
      story_number: rs.story_number,
      title: rs.title,
      content_marked: rs.content_marked,
      vocab_count: storyVocabs.length,
      vocabs: storyVocabs,
    });
  }

  cachedStories = stories;
  cachedVocabs = vocabs;
}

export function getAllStories(): Story[] {
  initData();
  return cachedStories!;
}

export function getStoryByNumber(storyNumber: number): Story | undefined {
  initData();
  return cachedStories!.find((s) => s.story_number === storyNumber);
}

export function getAllVocabs(): VocabItem[] {
  initData();
  return cachedVocabs!;
}

export function getVocabById(id: number): VocabItem | undefined {
  initData();
  return cachedVocabs!.find((v) => v.id === id);
}

export function searchVocabs(
  query: string,
  filters?: { storyNumber?: number | null; pos?: string | null }
): VocabItem[] {
  initData();
  const q = query.trim().toLowerCase();
  return cachedVocabs!.filter((v) => {
    if (filters?.storyNumber && v.story_number !== filters.storyNumber) {
      return false;
    }
    if (filters?.pos && filters.pos !== "all" && v.pos !== filters.pos) {
      return false;
    }
    if (!q) return true;
    if (v.word.toLowerCase().includes(q)) return true;
    if (v.meaning_vi.toLowerCase().includes(q)) return true;
    if (v.meaning_pdf.toLowerCase().includes(q)) return true;
    if (v.synonyms.some((s) => s.word.toLowerCase().includes(q) || s.meaning_vi.toLowerCase().includes(q))) {
      return true;
    }
    return false;
  });
}

export const POS_LABELS: Record<string, { label: string; color: string }> = {
  n: { label: "Danh từ", color: "bg-zinc-100 text-zinc-700 border-zinc-200/80" },
  v: { label: "Động từ", color: "bg-blue-50 text-blue-700 border-blue-200/80" },
  adj: { label: "Tính từ", color: "bg-zinc-100 text-zinc-700 border-zinc-200/80" },
  adv: { label: "Trạng từ", color: "bg-zinc-100 text-zinc-700 border-zinc-200/80" },
  phrase: { label: "Cụm từ", color: "bg-blue-50/70 text-blue-700 border-blue-200/70" },
  prep: { label: "Giới từ", color: "bg-zinc-100 text-zinc-700 border-zinc-200/80" },
  conj: { label: "Liên từ", color: "bg-zinc-100 text-zinc-700 border-zinc-200/80" },
  pron: { label: "Đại từ", color: "bg-zinc-100 text-zinc-700 border-zinc-200/80" },
};
