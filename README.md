# Noorul Quran (নূরুল কুরআন)

> কুরআনের আলোয় জীবন গড়ি

**Developer:** Gazi Sayem Uddin Samir  
**Repository:** https://github.com/SayemSamir/Noorul-Quran

Noorul Quran is a bilingual (Bengali & English) Islamic Quran platform featuring full-Quran reading and search, Tafhimul Quran Tafsir, Sihah Sittah & offline Hadith collections, 71 reciters audio playback with dual-reciter switching and A–B Ayah repeat, 604-page offline Mushaf, Islamic Library with PDF reader, Memorization plans, daily reminders, and Islamic lifestyle tools.

## Key Features

- **Quran Reader & Search:** 114 Surahs / 6,236 Ayahs with Arabic, Bengali, and English support, Tajweed Uthmani rendering, word-by-word learning, and Shaan-e-Nuzul UX.
- **Tafsir & Hadith:** Integrated Tafhimul Quran commentary and searchable offline Hadith database.
- **Audio & A–B Repeat:** 71 reciters, dual-reciter switcher, offline audio caching, queue, sleep timer, and `3×` / `5×` / `10×` / `∞` A–B Ayah repeat.
- **604-Page Offline Mushaf:** Batch-based downloading with progress tracking, pause/resume, and offline cache management.
- **Collections & Memorization:** Multi-folder bookmarks (deduplicated), pins, persistent notes with JSON backup import/export, and paginated cross-Surah memorization plans.
- **Accessibility & Themes:** WCAG 2.1 AA contrast across Light Parchment, Emerald, and Dark themes, keyboard focus trapping, nested Escape handling, and responsive mobile/tablet/desktop layouts.
- **PWA & Android Ready:** Service worker runtime caching (`vite-plugin-pwa`), in-app install prompt (including iOS Safari guide), offline connectivity indicator, and Capacitor Android packaging.

## Development & Build

```bash
npm install
npm run dev       # Express + Vite middleware on port 3000
npm run lint      # TypeScript check (tsc --noEmit)
npm run build     # Production Vite build + static data generation
```

## Android (Capacitor)

```bash
npm run app:add   # First-time Android platform setup
npm run app:sync  # Build web bundle and sync assets into Android project
npm run app:open  # Open in Android Studio
```

## Security Notes

- All external media, audio, and Tafsir server proxy routes enforce strict HTTPS host/slug allowlists, redirect-hop validation, and per-IP rate limiting.
- Environment credentials (such as optional Quran Foundation API credentials) are kept strictly server-side; see `.env.example`.
- User bookmarks, notes, reading preferences, and offline media remain local in browser storage/IndexedDB.