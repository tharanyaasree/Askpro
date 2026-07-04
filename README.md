# AskPro — Peer-to-Peer Technical Doubt Solving Platform

AskPro is a feature-rich, beautiful full-stack platform designed for students to post technical, academic, and placement preparation doubts, receive verified feedback from peers and experts, and earn recognition. The platform also embeds a real-time chatbot powered by **Gemini 3.5 Flash** for instant technical answers.

---

## 🚀 Core Features

1. **User Auth & Credit System**: Full registration/login flow using secure bcrypt password hashing and JWT sessions. Students earn **+5 Credit Points** whenever a peer marks their answer as helpful.
2. **Predefined Doubt Sections**: Consistent category structure spanning DSA, C++, Java, Python, Operating Systems, Interview Prep, Databases, and more. Easily filter doubts by section.
3. **Mark Helpful & Expertise Levels**: Students can reward high-quality peer responses by marking them as "Helpful". Authors earn credentials and progress through expert levels (e.g., Novice Scholar ➡️ Grandmaster Mentor).
4. **Public Profile & Specialized Badges**: Showcase user expertise, credit points, total posted questions, total answers, and a beautiful specialized category contribution chart.
5. **Expert Leaderboard**: Real-time ranks of top platform contributors. Ranks can be filtered by specific categories to locate dedicated area experts.
6. **AskPro AI Chatbot**: Floating instant resolution drawer calling the advanced **Gemini 3.5 Flash** model. Supports session-based conversation histories.
7. **One-Click Escalation**: If the AI chatbot's response is insufficient, students can escalate the discussion into a standard human forum post with pre-filled conversation details!

---

## 🛠️ Architecture & Tech Stack

- **Frontend**: React 19 (Hooks, functional components), Tailwind CSS, Lucide Icons, and beautiful typography.
- **Backend**: Node.js, Express.js API router, JWT authentication middleware, and modular controllers.
- **Database**: Robust dual-mode persistence:
  - **Mongoose / MongoDB** (active whenever a `MONGODB_URI` environment secret is provided).
  - **Local JSON DB fallback** (`db.json` automatically managed on disk when `MONGODB_URI` is absent), ensuring the platform runs immediately in development and preview modes.
- **AI Engine**: `@google/genai` (Gemini 3.5 Flash) on the secure server-side.

---

## ⚙️ Environment Variables (`.env`)

Configure the following variables in your **Settings > Secrets** panel or create a `.env` file at the root:

```env
# Gemini API key (Required for Chatbot. Injected automatically in AI Studio)
GEMINI_API_KEY="your_gemini_api_key"

# MongoDB Database Connection String (Optional, falls back to db.json on local disk)
MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/askpro"

# JWT Token Signing Secret (Optional, fallback provided)
JWT_SECRET="your_secure_jwt_secret_phrase"
```

---

## 📦 Directory Structure

```
├── models/
│   └── db.ts             # Schemas, interfaces, and database mode wrappers
├── controllers/
│   ├── authController.ts # Register, Login, and Stats calculations
│   ├── doubtController.ts# Doubts query, replies, helpful logic, leaderboard
│   └── chatController.ts # Gemini chatbot context builder & chat history
├── routes/
│   ├── authRoutes.ts     # Auth endpoints
│   ├── doubtRoutes.ts    # Doubts endpoints
│   └── chatRoutes.ts     # Chatbot endpoints
├── middleware/
│   └── auth.ts           # Route protection using JWT validation
├── src/
│   ├── components/       # Modular UI components
│   │   ├── CategorySelector.tsx
│   │   ├── DoubtCard.tsx
│   │   ├── ReplyItem.tsx
│   │   ├── Leaderboard.tsx
│   │   ├── Profile.tsx
│   │   ├── ChatbotWidget.tsx
│   │   └── AuthPage.tsx
│   ├── App.tsx           # Primary orchestrator
│   ├── main.tsx          # Client entry point
│   ├── index.css         # Styling, Inter/Space Grotesk, Scrollbars
│   └── types.ts          # Shared TypeScript type interfaces
├── server.ts             # Express & Vite development middleware startup file
├── package.json          # Node scripts and dependencies
└── tsconfig.json         # TypeScript compiler configurations
```

---

## 🚀 Quick Start Instructions

1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Start Dev Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to view the application.
3. **Build and Production Run**:
   ```bash
   npm run build
   npm start
   ```

---
*Created with ♥ in Google AI Studio Build.*
