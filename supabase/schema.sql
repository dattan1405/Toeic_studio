-- =============================================================================
-- TOEIC 500 Vocabulary (20 Stories) — Supabase PostgreSQL Schema
-- Designed for private study group (~10 learners), 100% Free Tier compatible
-- =============================================================================

-- 1. Static Content: Stories (20 code-switched stories)
create table if not exists public.stories (
  id int primary key, -- 1..20
  title text not null,
  content_marked text not null, -- Contains {{word|index}} tokens for interactive reader
  vocab_count int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Static Content: Vocabularies (509 items across 20 stories)
create table if not exists public.vocabularies (
  id serial primary key,
  story_id int not null references public.stories(id) on delete cascade,
  item_index int not null, -- 1..N within story
  slug text not null,
  word text not null,
  word_raw text not null,
  ipa_us text not null,
  ipa_uk text not null,
  pos text not null,
  meaning_vi text not null,
  meaning_pdf text not null,
  word_family jsonb not null default '[]'::jsonb,
  collocations jsonb not null default '[]'::jsonb,
  example_en text not null,
  example_vi text not null,
  audio_us_path text not null,
  audio_uk_path text not null,
  example_audio_path text not null,
  unique (story_id, item_index)
);

create index if not exists idx_vocabularies_story on public.vocabularies(story_id);
create index if not exists idx_vocabularies_word on public.vocabularies(lower(word));
create index if not exists idx_vocabularies_pos on public.vocabularies(pos);

-- 3. Static Content: TOEIC Synonyms & Paraphrases
create table if not exists public.vocab_synonyms (
  id serial primary key,
  vocab_id int not null references public.vocabularies(id) on delete cascade,
  synonym_word text not null,
  pos text not null,
  ipa text not null,
  meaning_vi text not null,
  paraphrase_note text not null,
  toeic_frequency text not null check (toeic_frequency in ('very_high', 'high'))
);

create index if not exists idx_vocab_synonyms_vocab on public.vocab_synonyms(vocab_id);
create index if not exists idx_vocab_synonyms_word on public.vocab_synonyms(lower(synonym_word));

-- 4. User Profiles (synced with Supabase Auth)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  daily_goal int not null default 20,
  target_score int not null default 650,
  streak_count int not null default 0,
  last_study_date date,
  created_at timestamptz not null default now()
);

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.user_profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 5. User SRS Progress (SM-2 Spaced Repetition per user & vocab)
create table if not exists public.user_vocab_progress (
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  vocab_id int not null references public.vocabularies(id) on delete cascade,
  status text not null default 'new' check (status in ('new', 'learning', 'review', 'mastered')),
  ease_factor real not null default 2.5,
  interval_days int not null default 0,
  repetitions int not null default 0,
  next_review_at timestamptz not null default now(),
  wrong_count int not null default 0,
  correct_count int not null default 0,
  last_reviewed_at timestamptz,
  primary key (user_id, vocab_id)
);

create index if not exists idx_uvp_due on public.user_vocab_progress(user_id, next_review_at);
create index if not exists idx_uvp_mistakes on public.user_vocab_progress(user_id, wrong_count) where wrong_count > 0;

-- 6. Study Logs (Analytics & Weekly Group Leaderboard)
create table if not exists public.study_logs (
  id bigserial primary key,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  vocab_id int not null references public.vocabularies(id) on delete cascade,
  mode text not null check (mode in ('story', 'flashcard', 'synonym', 'listening', 'part5')),
  is_correct boolean not null,
  response_time_ms int,
  created_at timestamptz not null default now()
);

create index if not exists idx_study_logs_user_date on public.study_logs(user_id, created_at desc);

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
alter table public.stories enable row level security;
alter table public.vocabularies enable row level security;
alter table public.vocab_synonyms enable row level security;
alter table public.user_profiles enable row level security;
alter table public.user_vocab_progress enable row level security;
alter table public.study_logs enable row level security;

-- Authenticated learners can read all static curriculum tables
create policy "Authenticated can read stories"
  on public.stories for select to authenticated using (true);

create policy "Authenticated can read vocabularies"
  on public.vocabularies for select to authenticated using (true);

create policy "Authenticated can read synonyms"
  on public.vocab_synonyms for select to authenticated using (true);

-- Group members (~10 users) can view each other's public profile (for Group Study Board)
create policy "Authenticated can view group profiles"
  on public.user_profiles for select to authenticated using (true);

create policy "Users update own profile"
  on public.user_profiles for update to authenticated using (auth.uid() = id);

-- Strict isolation for personal SRS progress & study logs
create policy "Users manage own vocab progress"
  on public.user_vocab_progress for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own study logs"
  on public.study_logs for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Safe view for Group Study Board (only aggregate stats, no private logs exposed)
create or replace view public.group_leaderboard as
select
  p.id as user_id,
  p.display_name,
  p.streak_count,
  p.last_study_date,
  count(uvp.vocab_id) filter (where uvp.status = 'mastered') as mastered_count,
  count(uvp.vocab_id) filter (where uvp.status in ('learning', 'review', 'mastered')) as studied_count
from public.user_profiles p
left join public.user_vocab_progress uvp on uvp.user_id = p.id
group by p.id, p.display_name, p.streak_count, p.last_study_date;
