 AskPro is a full-stack platform where students post technical, academic, and placement-prep doubts, get answers from peers, earn credit points, and climb a category-wise leaderboard — with a built-in Gemini-powered AI chatbot for instant help before a question ever needs a human.


🎯 Key Features

FeatureDescription Auth & Credit SystemRegister/login with bcrypt-hashed passwords and JWT sessions. Authors earn +5 credit points whenever a peer marks their answer helpful. Category-Based DoubtsFixed category taxonomy — DSA, C/C++, Java, Python, Frontend, Backend, Databases, OS, Networks, Aptitude, Interview Prep, Tools, and more. Filter feed by category instantly. Mark Helpful & Expert LevelsOne-tap "Helpful" marking rewards answer authors and moves them up expertise tiers (e.g. Novice Scholar → Grandmaster Mentor). Category LeaderboardReal-time contributor rankings, filterable per category to surface the actual subject-matter expert, not just the most active poster. Public Profiles & BadgesEach user gets a shareable profile showing credit points, questions asked, answers given, and a per-category contribution breakdown. AskPro AI ChatbotFloating drawer chatbot powered by Gemini (gemini-2.0-flash), with session-based conversation history and a graceful offline fallback responder. One-Click EscalationIf the AI's answer isn't enough, the whole chat thread escalates into a real forum post with the conversation pre-filled — no retyping the question. Zero-Config PersistenceShips with an embedded SQLite database (better-sqlite3) — no external DB setup needed to run locally or deploy.


🏗️ Architecture

┌─────────────────────────────────────────────────────────────┐
│                     REACT 19 CLIENT (Vite)                  │
│   AuthPage · CategorySelector · DoubtCard · ReplyItem       │
│   Leaderboard · Profile · ChatbotWidget                     │
└───────────────────────────┬─────────────────────────────────┘
                            │ REST (fetch) + JWT Bearer token
┌─────────────────────────── ▼ ───────────────────────────────────┐
│                    EXPRESS API SERVER (server.ts)               │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐     │
│  │ authRoutes   │  │ doubtRoutes  │  │ chatRoutes         │     │
│  │ authController│  │doubtController│ │ chatController    │     │
│  └──────┬───────┘  └──────┬───────┘  └─────────┬──────────┘     │
│         │                 │                    │                │
│  ┌──────▼─────────────────▼────────────────────▼───────────┐    │
│  │              middleware/auth.ts (JWT guard)             │   │
│  └──────┬─────────────────────────────────────┬────────────┘   │
│         │                                     │                 │
│  ┌──────▼───────────┐                ┌────────-▼-────────────┐  │
│  │ models/db.ts      │               │  Gemini(@google/genai)│  │
│  │ better-sqlite3 WAL│               │ gemini-2.0-flash      │  │
│  │ users·doubts·     │               │ + offline fallback    │  │
│  │ replies·chatMsgs  │               │   responder           │  │
│  └───────────────────┘               └───────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘

🔑 Core Flow

LayerResponsibilityTechClientUI, auth state, doubt feed, chatbot drawerReact 19, Tailwind CSS, Lucide Icons, Framer Motion (motion)APIAuth, doubt CRUD, replies, leaderboard, chatNode.js, Express 4, JWT (jsonwebtoken), bcryptjsDataUsers, Doubts, Replies, Chat historySQLite via better-sqlite3 (file: database.sqlite)AIInstant doubt resolutionGoogle Gemini (@google/genai), server-side only


💬 Example User Journey

Student  →  Signs up  →  +0 credits, Novice Scholar

Student  →  Posts doubt: "Difference between overloading
             and overriding in Java?"
             Category: Java

Peer     →  Replies with a clear explanation

Student  →  Marks reply "Helpful"
             → Peer author: +5 credit points
             → Leaderboard (Java category) updated
 

📁 Project Structure

askpro/
│
├── server.ts                   Express + Vite dev middleware bootstrap
├── models/
│   └── db.ts                   SQLite schema, interfaces, DB helpers
├── controllers/
│   ├── authController.ts       Register, login, JWT issuing, stats
│   ├── doubtController.ts      Doubts, replies, helpful votes, leaderboard
│   └── chatController.ts       Gemini chatbot + fallback responder
├── middleware/
│   └── auth.ts                 JWT route protection
├── src/
│   ├── App.tsx                 Primary client orchestrator
│   ├── main.tsx                 Client entry point
│   ├── index.css                Global styling, typography, scrollbars
│   ├── types.ts                 Shared TypeScript interfaces
│   └── components/
│       ├── AuthPage.tsx
│       ├── CategorySelector.tsx
│       ├── DoubtCard.tsx
│       ├── ReplyItem.tsx
│       ├── Leaderboard.tsx
│       ├── Profile.tsx
│       └── ChatbotWidget.tsx
├── tests/
│   └── chatController.test.ts
├── database.sqlite             Local persisted data (auto-created)
├── vite.config.ts
├── package.json
└── .env                        Environment configuration


⚙️ Environment Variables

env# Required — powers the AI chatbot
GEMINI_API_KEY="your_gemini_api_key"

# Optional — model override (defaults to gemini-2.0-flash)
GEMINI_MODEL="gemini-2.0-flash"

# Optional — JWT signing secret (a dev default is used if omitted)
JWT_SECRET="your_secure_jwt_secret_phrase"


🚀 Quick Start

1 · Install dependencies

bashnpm install

2 · Configure environment

bashcp .env.example .env   # then add your GEMINI_API_KEY

3 · Run in development

bashnpm run dev

Visit http://localhost:3000

4 · Build & run for production

bashnpm run build
npm start


🛠️ Tech Stack

LayerTechnologyFrontendReact 19, Vite, Tailwind CSS v4, Lucide Icons, MotionBackendNode.js, Express 4, TypeScript, tsx / esbuildAuthJWT (jsonwebtoken), bcryptjsDatabaseSQLite (better-sqlite3, WAL mode)AIGoogle Gemini via @google/genai


🗺️ Roadmap

StageStatusDescription
1✅ DoneAuth, credit system, doubt posting, categories
2✅ DoneReplies, "mark helpful", expert levels, public profiles
3✅ DoneCategory leaderboard
4🔲 Planned Real-time notifications, tag-based search, moderation tools
