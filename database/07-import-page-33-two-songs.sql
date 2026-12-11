-- Import the two separate chord sheets printed on page 33 of the supplied PDF.
-- Run once in Supabase Dashboard -> SQL Editor.
-- Lyrics and artist are intentionally left empty; chords are transcribed from the source.

insert into public.songs (title, artist, original_key, lyrics, chords)
select
  'Unmadini Hanguna',
  null,
  'C',
  '[]'::jsonb,
  '[
    {"type":"intro","label":"Intro","text":"C | Am | F | G"},
    {"type":"chorus","label":"Chorus","text":"C | - | Dm | -\nG | - | C | -\nC | - | Dm | -\nG | - | C | -\nC | - | Dm | -\nF | - | G | -"},
    {"type":"interlude","label":"Inter","text":"C | Am | F | G"},
    {"type":"arrangement","label":"Arrangement","text":"C | Bb | F | G#\nG"},
    {"type":"verse","label":"Verse","text":"C | - | Dm | -\nEm | - | Am | -\nC | A | Dm | -\nEm | G | Am | -\nF | - | Am | -\nDm | - | G | -"}
  ]'::jsonb
where not exists (
  select 1 from public.songs where lower(trim(title)) = lower('Unmadini Hanguna')
);

insert into public.songs (title, artist, original_key, lyrics, chords)
select
  'Moge Sihine Obai',
  null,
  'C',
  '[]'::jsonb,
  '[
    {"type":"intro","label":"Intro","text":"C | G | Am | F\nC | G | Am | F\nC | G | Am | F\nC | G | F | -"},
    {"type":"chorus","label":"Chorus","text":"C | - | Em | -\nAm | - | F | -\nC | - | G | -\nAm | - | G | -"},
    {"type":"verse","label":"Verse","text":"C | - | Am | -\nDm | - | G | -\nG | - | C | -"},
    {"type":"ending","label":"End","text":"Cmaj7"}
  ]'::jsonb
where not exists (
  select 1 from public.songs where lower(trim(title)) = lower('Moge Sihine Obai')
);
