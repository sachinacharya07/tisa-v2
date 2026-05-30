# TISA v2 — Complete Setup Guide
> Track. Improve. Study. Ace.

## 📁 Project Structure
```
tisa-v2/
├── index.html              ← Hub page (start here)
├── manifest.json           ← PWA manifest
├── sw.js                   ← Service worker (offline support)
├── css/
│   └── tisa.css            ← Shared design system (themes, components)
├── js/
│   └── tisa.js             ← Firebase, AI, utilities (shared across all pages)
├── pages/
│   ├── quiz.html           ← AI Quiz Generator
│   ├── schedule.html       ← AI Study Schedule Builder
│   ├── mistakes.html       ← AI Mistake Analyser
│   ├── explainer.html      ← Concept Explainer (timer companion)
│   ├── flashcards.html     ← AI Flashcards with SM-2 spaced repetition
│   ├── analytics.html      ← Performance Analytics + PDF export
│   ├── goals.html          ← Goals, Badges, XP, Coins, Accountability
│   └── tools.html          ← Session Notes, Timer History, Syllabus, Mock Tests
└── assets/
    ├── icon-192.png        ← PWA icon (add your own)
    └── icon-512.png        ← PWA icon (add your own)
```

---

## 🔥 Firebase Setup (Same Project as TISA v1)

The Firebase config in `js/tisa.js` already points to your existing `tisastudycompanion` project.

**Nothing to change** — it reads your existing `studyData`, `todos`, and `users` collections.

---

## 🔐 Firestore Security Rules

Add these to your existing Firestore rules (Firebase Console → Firestore → Rules):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Existing users collection (keep your current rules, add these)
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;

      // Quiz history (new subcollection)
      match /quizzes/{qid} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
    }

    // Leaderboard — users can read all, write only their own
    match /users/{uid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

---

## 🤖 AI Setup (Gemini — Free)

TISA v2 uses **Google Gemini API** (free tier) for all AI features.

### Get your free API key:
1. Go to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Click **Create API Key**
3. Copy the key

### Add to TISA:
- Open any TISA v2 page
- The AI will work with the default project key immediately
- For your own key: in `js/tisa.js`, replace the fallback key or users can save their key via localStorage:
  ```js
  localStorage.setItem('tisa_gemini_key', 'YOUR_KEY_HERE')
  ```

### Free tier limits:
- Gemini 1.5 Flash: **15 requests/minute, 1M tokens/day** — more than enough
- Gemini 1.5 Flash-8B: backup model (even higher limits)
- Automatic fallback between models if rate limited

---

## 🚀 Deployment

### Option 1: Vercel (Recommended)
```bash
# Push to GitHub first, then:
# 1. Go to vercel.com → New Project
# 2. Import your GitHub repo
# 3. Framework: Other (static)
# 4. Root directory: tisa-v2/
# 5. Deploy!
```

### Option 2: Netlify
```bash
# Drag & drop the tisa-v2/ folder to netlify.com/drop
# Or connect GitHub repo for auto-deploys
```

### Option 3: GitHub Pages
```bash
# In your repo settings → Pages → Source: main branch / root or /docs
# Rename tisa-v2/ folder to docs/ if using /docs option
```

### Option 4: Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# Public directory: tisa-v2
# Single page app: No
firebase deploy
```

---

## 📱 PWA Icons

Add your icons to the `assets/` folder:
- `icon-192.png` — 192×192 pixels
- `icon-512.png` — 512×512 pixels

Quick way to generate: Use [realfavicongenerator.net](https://realfavicongenerator.net) with your TISA logo.

---

## 🗂️ localStorage Keys Used

| Key | Purpose |
|-----|---------|
| `tisa_data` | Main study data from TISA v1 (shared) |
| `tisa_j2_v1` | Journal entries from TISA v1 (shared) |
| `tisa_daily_goal` | Daily hour goal (shared with v1) |
| `tisa_theme` | Current theme |
| `tisa_gemini_key` | User's Gemini API key |
| `tisa_v2_flashcards` | Flashcard decks + SM-2 state |
| `tisa_v2_goals` | Weekly goal, daily goal settings |
| `tisa_v2_badges` | Earned badges with dates |
| `tisa_v2_owned` | Shop items purchased |
| `tisa_v2_sessions` | Session notes |
| `tisa_v2_syllabus` | Syllabus tracker data |
| `tisa_v2_mock` | Saved mock tests |
| `tisa_v2_partner` | Accountability partner username |
| `tisa_explain_history` | Concept explainer session history |
| `tisa_ep_history` | Exam/test results from v1 |
| `tisa_best_streak` | All-time best streak |

---

## 🎨 Themes

Available themes (set via theme dots on hub or `window.tisaTheme.set('name')`):

| Theme | Key |
|-------|-----|
| 🌿 Light (default) | `light` |
| 🌙 Dark | `dark` |
| 🌸 Sakura | `sakura` |
| 🌊 Ocean | `ocean` |
| 🌃 Midnight | `midnight` |
| ⚫ OLED Black | `oled` |

---

## ✨ Features List

### 🧠 AI Features
- [x] AI Quiz Generator (MCQ, True/False, Fill-in-blank, explanations)
- [x] AI Study Schedule Builder (weekly plan from exam dates)
- [x] AI Mistake Analyser (pattern detection from journal)
- [x] Concept Explainer (5 modes: simple/detailed/visual/exam/2-min)
- [x] AI Flashcard Generator with SM-2 spaced repetition

### 📊 Analytics
- [x] Subject time breakdown pie chart
- [x] Score trend bar chart
- [x] Best study day heatmap
- [x] Mood vs performance correlation
- [x] Score predictor
- [x] Weekly summary
- [x] PDF export

### 🎯 Goals & Motivation
- [x] Weekly study goal with ring chart
- [x] Daily goal adjustment
- [x] XP level system (8 levels)
- [x] 18 achievement badges
- [x] Leaderboard (week/month/all-time)
- [x] Study coins + theme shop
- [x] Accountability partner linking
- [x] Streak tracking + best streak

### 🛠️ Tools
- [x] Session notes (subject, topics, duration, notes)
- [x] Full timer history with bar chart
- [x] Syllabus topic tracker with progress
- [x] Mock test builder (create, shuffle, auto-grade, review)

### 📱 PWA
- [x] Installable on Android & iOS
- [x] Offline support via service worker
- [x] App shortcuts (quiz, flashcards, analytics)
- [x] Theme persistence

---

## 🔗 Connecting with TISA v1

TISA v2 reads data written by v1:
- **Study hours** → reads `tisa_data.studyData`
- **Journal mistakes** → reads `tisa_j2_v1` (type: 'mistake')
- **Test history** → reads `tisa_ep_history`
- **Daily goal** → reads `tisa_daily_goal`
- **Todos** → reads `tisa_data.todos`

No migration needed — just open v2 and all your v1 data appears.

---

## 👨‍💻 Built by Sachin
TISA v2 — June 2026 · made with 💚
