import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { initDatabase } from './models/db.js';
import authRoutes from './routes/authRoutes.js';
import doubtRoutes from './routes/doubtRoutes.js';

// Load environment variables from .env
dotenv.config();

async function startServer() {
  // Initialize DB before starting server
  await initDatabase();

  const app = express();
  const PORT = 3000;

  // JSON request body parser
  app.use(express.json());

  // Log requests in a neat formatting
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', authRoutes); // Supports GET /api/users/me -> maps to authRoutes /me
  app.use('/api', doubtRoutes);      // Supports /api/doubts, /api/leaderboard, /api/categories, etc.

  // Serves Vite client-side static assets or mounts Vite dev server middleware
  if (process.env.NODE_ENV !== 'production') {
    console.log("Starting server in DEVELOPMENT mode with Vite dev middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`==================================================`);
    console.log(` AskPro server is running on http://localhost:${PORT}`);
    console.log(` Ingress routes mapped correctly.`);
    console.log(`==================================================`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
