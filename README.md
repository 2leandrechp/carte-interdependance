# Carte d'Interdépendance (Interactive Concept Dependency Graph)

Interactive Next.js web application that generates a force-directed conceptual interdependence graph from any root topic using the **DeepSeek API** and `react-force-graph-2d`.

## Features

- **Multi-depth exploration (Depth 1 to 3):** Generates direct dependencies, sub-branches, and cross-links between concepts.
- **Interactive 2D force graph:** Click, zoom, drag, and inspect every link's strength score (1–10) and French explanation.
- **Local response caching:** Automatically caches generated graphs in `cache.json` to avoid redundant API calls.

## Tech Stack

- **Next.js** (App Router) + **React** + **TypeScript**
- **react-force-graph-2d** for interactive graph rendering
- **DeepSeek API** (`deepseek-chat`) for structured JSON graph generation
- **Lucide React** & **Tailwind CSS**

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure your API key:**
   ```bash
   cp .env.example .env.local
   ```
   Then edit `.env.local` and set your `DEEPSEEK_API_KEY`.

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
