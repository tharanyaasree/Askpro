import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DB } from '../models/db.js'; // Note: Node ESM requires .js extensions or bundler supports it. In our custom server build with esbuild, esbuild resolves TS/JS seamlessly, but let's import using relative path without .js or let's use standard resolution. Since tsx compiles ts directly and esbuild resolves, standard absolute/relative imports like '../models/db' are fully supported and standard in TS.
import { AuthenticatedRequest } from '../middleware/auth.js';

const JWT_SECRET = process.env.JWT_SECRET || 'askpro-super-secret-key-change-me-in-production';

// Generate JWT token helper
function generateToken(id: string, email: string): string {
  return jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '7d' });
}

export async function register(req: any, res: Response) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: "Please provide name, email, and password." });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters long." });
      return;
    }

    const existingUser = await DB.users.findOne({ email });
    if (existingUser) {
      res.status(400).json({ error: "A user with this email already exists." });
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = await DB.users.create({
      name,
      email,
      passwordHash
    });

    const token = generateToken(user.id, user.email);

    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        creditPoints: user.creditPoints
      }
    });
  } catch (error: any) {
    console.error("Register error:", error);
    res.status(500).json({ error: "An error occurred during registration." });
  }
}

export async function login(req: any, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Please provide email and password." });
      return;
    }

    const user = await DB.users.findOne({ email });
    if (!user) {
      res.status(400).json({ error: "Invalid email or password." });
      return;
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ error: "Invalid email or password." });
      return;
    }

    const token = generateToken(user.id, user.email);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        creditPoints: user.creditPoints
      }
    });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({ error: "An error occurred during login." });
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Support viewing other user profiles using target query param userId
    const targetUserId = req.query.userId ? req.query.userId as string : req.user.id;

    const user = await DB.users.findById(targetUserId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Calculate detailed statistics
    const doubtsPosted = await DB.doubts.countByUser(user.id);
    const repliesGiven = await DB.replies.countByUser(user.id);
    const helpfulMarksReceived = await DB.replies.countLikesReceived(user.id);

    // Category-wise breakdown of replies
    const userReplies = await DB.replies.getRepliesByUser(user.id);
    const categoryStats: { [category: string]: number } = {};

    for (const reply of userReplies) {
      const doubt = await DB.doubts.findById(reply.doubtId);
      if (doubt) {
        const cat = doubt.category;
        categoryStats[cat] = (categoryStats[cat] || 0) + 1;
      }
    }

    // Convert stats to a clean array format
    const categoryBreakdown = Object.keys(categoryStats).map(category => ({
      category,
      count: categoryStats[category]
    })).sort((a, b) => b.count - a.count);

    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        creditPoints: user.creditPoints,
        createdAt: user.createdAt
      },
      stats: {
        doubtsPosted,
        repliesGiven,
        helpfulMarksReceived,
        categoryBreakdown
      }
    });
  } catch (error: any) {
    console.error("GetMe error:", error);
    res.status(500).json({ error: "An error occurred while fetching profile." });
  }
}
