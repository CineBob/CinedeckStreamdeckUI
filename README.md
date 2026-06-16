# Cinedeck CD2 Stream Deck Plugin

Stream Deck XL plugin for controlling Cinedeck CD2 over the REST API (default `http://localhost:8989`).

## Setup

```powershell
cd C:\Users\User\cinedeck-cd2-streamdeck
npm install
npm run build
streamdeck link com.robertridder.cinedeck-cd2.sdPlugin
```

## Development

```powershell
npm run watch
```

Configure **Cinedeck Host**, **Deck Name**, and **Row Index** (0–3) per key in the property inspector.

## Phase 1 layout

Build row 0 (columns 2–7) first, then replicate rows 1–3 and add scroll/gang keys for the full 8×4 XL profile.

## Docs

- Cinedeck API: `Cinedeck_API/Cinedeck_openapi2.0.0.json`
- Stream Deck KB: reference copy in sibling `cinedeckplay1/docs/rag-streamdeck-dev`
