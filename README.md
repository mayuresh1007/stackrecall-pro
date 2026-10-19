# StackRecall Pro — Science-Backed Learning Engine

A minimalist, keyboard-first, neuroscience-backed web application built with **Next.js 16 (Turbopack)** and **React 19**, designed to turn average learners into high-retention pro learners.

---

## 🚀 Key Features

### 1. Multi-Subject Workspace Folders
- Organize learning into dedicated subject containers (e.g., **JavaScript**, **Python**, **Rust**, **Neuroscience & AI**).
- Each Subject Folder features:
  - Custom Emoji icon, accent color, and learning curriculum description.
  - Dedicated Subject Dashboard Banner with live retention score, concepts count, and due cards.
  - Filtered Knowledge Stack showing concepts learned in that particular subject.
  - One-click **"Sprint in [Subject]"** and **"Review [Subject] Cards"**.
  - Dynamic subject folder creation and live card reassignment.

### 2. Activity & Learning Audit Log Engine
- Complete, permanent audit trail maintaining records for every user action:
  - Focus Sprints launched & completed (with minutes tracked).
  - Hippocampal gap pauses taken.
  - Overthinking brain dumps shredded.
  - Feynman blurts stacked (word counts and self-test questions).
  - Spaced repetition recall reviews (Hard / Good / Easy ratings, stage progression).
  - Subject folder creations and modifications.
- Live **Activity Logs Modal** (`📜 Logs` in header):
  - 4-card analytics overview: Total Focus Minutes, Concepts Stacked, Recall Reviews Done, Day Streak.
  - Filter logs by Subject Folder or Action Type.
  - **Export Logs as CSV** for spreadsheets, Notion, or portfolio proof of work.
  - **Export / Import JSON** for backup and data portability.

### 3. Monetization & Commercial Launch Ready
- **StackRecall Pro** subscription and lifetime license tier:
  - Monthly ($9/mo) or Lifetime Pass ($49).
  - Instant license key activation (e.g., enter `PRO-2026`).
  - Pro perks: Unlimited subject folders, advanced forgetting curve analytics, audio gap bells, CSV/Anki export.
  - Ready for Stripe / LemonSqueezy embed.

### 4. Four Neuroscience-Backed Learning Protocols
1. **Focus Sprints with Hippocampal Gap Pauses** (Dr. Andrew Huberman & Dr. Sahar Yousef) — 25m/50m timers with automated 15-second eye-closed pauses for 20× neural replay.
2. **A/B Overthinking & Mind Dump Shredder** (Prashant Kirad) — Declutter open loops before starting study.
3. **Closed-Book Feynman "Blurt" Capture** (Dr. Barbara Oakley) — Plain English synthesis with character counter, self-test questions, and anchor metaphors.
4. **The Living Knowledge Stack (1-3-7-21 Spaced Repetition)** (Dr. Nikolay Kukushkin) — Auto-scheduling 3D flashcard recall gate to prevent post-completion forgetting.

---

## 🛠️ Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Build for production**:
   ```bash
   npm run build
   ```

---

## 🌐 1-Click Hosting & Deployment

### Deploy to Vercel (Recommended)
1. Push this project to GitHub.
2. Go to [vercel.com](https://vercel.com) and click **"Add New Project"**.
3. Import your repository and click **"Deploy"**. Vercel will automatically detect Next.js and build it with Turbopack.

### Deploy to Netlify
1. Connect your repository in Netlify.
2. Build command: `npm run build`
3. Publish directory: `.next`

---

## ⌨️ Keyboard Shortcuts
- `Space`: Pause / Resume Focus Sprint timer
- `Ctrl + Enter`: Push Feynman Blurt to Knowledge Stack
- `1` / `2` / `3`: Rate recall difficulty (1 = Hard, 2 = Good, 3 = Easy)
- `Esc`: Close any active modal
