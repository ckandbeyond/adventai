# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
npm install          # Install dependencies
npm run dev          # Start development server (port 3000)
npm run build        # Build for production
npm run preview      # Preview production build
```

## Environment Setup

Set `GEMINI_API_KEY` in `.env.local` for the Gemini AI features to work.

## Architecture Overview

This is an AI-powered Advent Calendar React application built with Vite. It uses Google's Gemini API for AI-powered features like theme generation and image creation.

### Core Structure

- **Entry point**: `index.tsx` renders `App.tsx`
- **Main app**: `App.tsx` manages global state (mode, theme, days) and persists to localStorage
- **Types**: `types.ts` defines `DayData`, `ThemeConfig`, `ContentType`, and `AppState`
- **Constants**: `constants.ts` contains `INITIAL_THEME` and `generateInitialDays()` (24 days)

### Two Modes

1. **Creator Mode**: Edit calendar content, add links to days, customize theme with AI
2. **Fan Mode**: View and unlock daily content (free, paid, or rewarded unlocks)

### Components

- `DayWindow.tsx`: Individual calendar day tile with animated door opening effect
- `ContentModal.tsx`: Modal for viewing/editing day content with AI auto-fill and banner generation
- `CreatorTools.tsx`: Theme customization panel with AI-powered theme generation

### AI Service (`services/geminiService.ts`)

Uses `@google/genai` SDK with these functions:
- `generateThemeConfig()`: Creates color/font theme from text prompt (uses `gemini-2.5-flash`)
- `generateThemeImage()`: Generates background images (uses `gemini-2.5-flash-image`)
- `analyzeLinkContent()`: Auto-fills title/description from URL using Google Search tool
- `generateBannerImage()`: Creates header images for day content

### Key Libraries

- **framer-motion**: Animations (door opening, modals, transitions)
- **lucide-react**: Icons
- **canvas-confetti**: Celebration effects on unlock
- **@google/genai**: Gemini AI integration

### State Persistence

Theme and day data are saved to localStorage keys `advent_theme` and `advent_days`.
