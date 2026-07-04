import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

// Fixed category list
export const CATEGORIES = [
  "C Programming",
  "C++",
  "Java",
  "Python",
  "Frontend Development (HTML/CSS/JS/React)",
  "Backend Development (Node/Express/APIs)",
  "Databases (SQL/MongoDB)",
  "Data Structures & Algorithms",
  "Operating Systems",
  "Computer Networks",
  "Placement Aptitude",
  "Interview Prep / HR Round",
  "Tools (Git, Docker, VS Code, etc.)",
  "Other"
];

// Core Interfaces
export interface IUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  creditPoints: number;
  createdAt: Date;
}

export interface IDoubt {
  id: string;
  title: string;
  body: string;
  category: string;
  authorId: string; // ref users
  createdAt: Date;
}

export interface IReply {
  id: string;
  doubtId: string; // ref doubts
  authorId: string; // ref users
  text: string;
  likes: number;
  likedBy: string[]; // array of userIds
  createdAt: Date;
}

export interface IChatMessage {
  id: string;
  userId: string; // ref users
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
}

// Database Connection instance
let db: Database.Database;
const DB_SQLITE_FILE = path.join(process.cwd(), 'database.sqlite');
const DB_JSON_FILE = path.join(process.cwd(), 'db.json');

// Initialize database
export async function initDatabase() {
  console.log(`Initializing SQLite database at: ${DB_SQLITE_FILE}`);
  
  // Establish connection
  db = new Database(DB_SQLITE_FILE);
  
  // Enable foreign key support
  db.pragma('foreign_keys = ON');
  
  // Create tables if they do not exist
  db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL,
      creditPoints INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS doubts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL,
      authorId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY(authorId) REFERENCES users(id) ON DELETE CASCADE
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS replies (
      id TEXT PRIMARY KEY,
      doubtId TEXT NOT NULL,
      authorId TEXT NOT NULL,
      text TEXT NOT NULL,
      likes INTEGER DEFAULT 0,
      likedBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY(doubtId) REFERENCES doubts(id) ON DELETE CASCADE,
      FOREIGN KEY(authorId) REFERENCES users(id) ON DELETE CASCADE
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `).run();

  // Create Indexes for performance optimization
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`).run();
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_doubts_category ON doubts(category)`).run();
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_replies_doubtId ON replies(doubtId)`).run();
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_chat_messages_userId ON chat_messages(userId)`).run();

  console.log("SQLite tables and indexes verified successfully.");

  // Check if we need to migrate legacy db.json data
  await migrateLegacyData();
}

// Check for legacy JSON data and migrate to SQLite database
async function migrateLegacyData() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  
  if (userCount && userCount.count === 0 && fs.existsSync(DB_JSON_FILE)) {
    try {
      console.log("Found legacy db.json and empty SQLite DB. Starting automated migration...");
      const jsonContent = fs.readFileSync(DB_JSON_FILE, 'utf-8');
      const legacyData = JSON.parse(jsonContent);
      
      const insertUser = db.prepare('INSERT INTO users (id, name, email, passwordHash, creditPoints, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
      const insertDoubt = db.prepare('INSERT INTO doubts (id, title, body, category, authorId, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
      const insertReply = db.prepare('INSERT INTO replies (id, doubtId, authorId, text, likes, likedBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)');
      const insertChat = db.prepare('INSERT INTO chat_messages (id, userId, role, content, createdAt) VALUES (?, ?, ?, ?, ?)');

      // Use a transaction for fast & atomical insertions
      const migrationTx = db.transaction(() => {
        // 1. Migrate Users
        if (Array.isArray(legacyData.users)) {
          for (const user of legacyData.users) {
            try {
              insertUser.run(
                user.id, 
                user.name, 
                user.email.toLowerCase(), 
                user.passwordHash, 
                user.creditPoints || 0, 
                user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString()
              );
            } catch (err) {
              console.warn(`Could not migrate user ${user.email}:`, err);
            }
          }
        }

        // 2. Migrate Doubts
        if (Array.isArray(legacyData.doubts)) {
          for (const d of legacyData.doubts) {
            try {
              insertDoubt.run(
                d.id, 
                d.title, 
                d.body, 
                d.category, 
                d.authorId, 
                d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString()
              );
            } catch (err) {
              console.warn(`Could not migrate doubt ${d.id}:`, err);
            }
          }
        }

        // 3. Migrate Replies
        if (Array.isArray(legacyData.replies)) {
          for (const r of legacyData.replies) {
            try {
              insertReply.run(
                r.id, 
                r.doubtId, 
                r.authorId, 
                r.text, 
                r.likes || 0, 
                JSON.stringify(r.likedBy || []), 
                r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString()
              );
            } catch (err) {
              console.warn(`Could not migrate reply ${r.id}:`, err);
            }
          }
        }

        // 4. Migrate Chat Messages
        if (Array.isArray(legacyData.chatMessages)) {
          for (const m of legacyData.chatMessages) {
            try {
              insertChat.run(
                m.id, 
                m.userId, 
                m.role, 
                m.content, 
                m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString()
              );
            } catch (err) {
              console.warn(`Could not migrate chat message ${m.id}:`, err);
            }
          }
        }
      });

      migrationTx();
      console.log("Automated data migration from legacy db.json completed successfully!");
      
      // Optionally rename db.json to preserve a backup, rather than deletion
      const backupPath = path.join(process.cwd(), 'db.json.backup');
      fs.renameSync(DB_JSON_FILE, backupPath);
      console.log(`Legacy db.json renamed to db.json.backup to prevent re-migration.`);
    } catch (e) {
      console.error("Migration from legacy db.json failed:", e);
    }
  }
}

// Unified SQLite Database Adapter
export const DB = {
  users: {
    async findOne(query: { email?: string }): Promise<IUser | null> {
      if (query.email) {
        const row = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(query.email.toLowerCase()) as any;
        if (!row) return null;
        return {
          id: row.id,
          name: row.name,
          email: row.email,
          passwordHash: row.passwordHash,
          creditPoints: row.creditPoints,
          createdAt: new Date(row.createdAt)
        };
      }
      return null;
    },

    async findById(id: string): Promise<IUser | null> {
      const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
      if (!row) return null;
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        passwordHash: row.passwordHash,
        creditPoints: row.creditPoints,
        createdAt: new Date(row.createdAt)
      };
    },

    async create(data: { name: string; email: string; passwordHash: string }): Promise<IUser> {
      const id = Math.random().toString(36).substring(2, 11);
      const emailLower = data.email.toLowerCase();
      const createdAt = new Date().toISOString();
      db.prepare('INSERT INTO users (id, name, email, passwordHash, creditPoints, createdAt) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, data.name, emailLower, data.passwordHash, 0, createdAt);
      return {
        id,
        name: data.name,
        email: emailLower,
        passwordHash: data.passwordHash,
        creditPoints: 0,
        createdAt: new Date(createdAt)
      };
    },

    async addPoints(id: string, points: number): Promise<IUser | null> {
      db.prepare('UPDATE users SET creditPoints = creditPoints + ? WHERE id = ?').run(points, id);
      return this.findById(id);
    },

    async getLeaderboard(category?: string): Promise<Array<{ id: string; name: string; creditPoints: number }>> {
      const rows = db.prepare('SELECT id, name, creditPoints FROM users ORDER BY creditPoints DESC LIMIT 15').all() as any[];
      return rows.map(row => ({
        id: row.id,
        name: row.name,
        creditPoints: row.creditPoints
      }));
    }
  },

  doubts: {
    async find(filter: { category?: string } = {}): Promise<IDoubt[]> {
      let rows: any[];
      if (filter.category) {
        rows = db.prepare('SELECT * FROM doubts WHERE category = ? ORDER BY createdAt DESC').all(filter.category) as any[];
      } else {
        rows = db.prepare('SELECT * FROM doubts ORDER BY createdAt DESC').all() as any[];
      }
      return rows.map(row => ({
        id: row.id,
        title: row.title,
        body: row.body,
        category: row.category,
        authorId: row.authorId,
        createdAt: new Date(row.createdAt)
      }));
    },

    async findById(id: string): Promise<IDoubt | null> {
      const row = db.prepare('SELECT * FROM doubts WHERE id = ?').get(id) as any;
      if (!row) return null;
      return {
        id: row.id,
        title: row.title,
        body: row.body,
        category: row.category,
        authorId: row.authorId,
        createdAt: new Date(row.createdAt)
      };
    },

    async create(data: { title: string; body: string; category: string; authorId: string }): Promise<IDoubt> {
      const id = Math.random().toString(36).substring(2, 11);
      const createdAt = new Date().toISOString();
      db.prepare('INSERT INTO doubts (id, title, body, category, authorId, createdAt) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, data.title, data.body, data.category, data.authorId, createdAt);
      return {
        id,
        title: data.title,
        body: data.body,
        category: data.category,
        authorId: data.authorId,
        createdAt: new Date(createdAt)
      };
    },

    async countAll(): Promise<number> {
      const result = db.prepare('SELECT COUNT(*) as count FROM doubts').get() as any;
      return result ? result.count : 0;
    },

    async countByUser(authorId: string): Promise<number> {
      const result = db.prepare('SELECT COUNT(*) as count FROM doubts WHERE authorId = ?').get(authorId) as any;
      return result ? result.count : 0;
    }
  },

  replies: {
    async findByDoubtId(doubtId: string): Promise<IReply[]> {
      const rows = db.prepare('SELECT * FROM replies WHERE doubtId = ? ORDER BY createdAt ASC').all(doubtId) as any[];
      return rows.map(row => ({
        id: row.id,
        doubtId: row.doubtId,
        authorId: row.authorId,
        text: row.text,
        likes: row.likes,
        likedBy: JSON.parse(row.likedBy || '[]'),
        createdAt: new Date(row.createdAt)
      }));
    },

    async countRepliesForDoubt(doubtId: string): Promise<number> {
      const result = db.prepare('SELECT COUNT(*) as count FROM replies WHERE doubtId = ?').get(doubtId) as any;
      return result ? result.count : 0;
    },

    async countAll(): Promise<number> {
      const result = db.prepare('SELECT COUNT(*) as count FROM replies').get() as any;
      return result ? result.count : 0;
    },

    async countByUser(authorId: string): Promise<number> {
      const result = db.prepare('SELECT COUNT(*) as count FROM replies WHERE authorId = ?').get(authorId) as any;
      return result ? result.count : 0;
    },

    async getRepliesByUser(authorId: string): Promise<IReply[]> {
      const rows = db.prepare('SELECT * FROM replies WHERE authorId = ?').all(authorId) as any[];
      return rows.map(row => ({
        id: row.id,
        doubtId: row.doubtId,
        authorId: row.authorId,
        text: row.text,
        likes: row.likes,
        likedBy: JSON.parse(row.likedBy || '[]'),
        createdAt: new Date(row.createdAt)
      }));
    },

    async findById(id: string): Promise<IReply | null> {
      const row = db.prepare('SELECT * FROM replies WHERE id = ?').get(id) as any;
      if (!row) return null;
      return {
        id: row.id,
        doubtId: row.doubtId,
        authorId: row.authorId,
        text: row.text,
        likes: row.likes,
        likedBy: JSON.parse(row.likedBy || '[]'),
        createdAt: new Date(row.createdAt)
      };
    },

    async create(data: { doubtId: string; authorId: string; text: string }): Promise<IReply> {
      const id = Math.random().toString(36).substring(2, 11);
      const createdAt = new Date().toISOString();
      const likedBy = JSON.stringify([]);
      db.prepare('INSERT INTO replies (id, doubtId, authorId, text, likes, likedBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, data.doubtId, data.authorId, data.text, 0, likedBy, createdAt);
      return {
        id,
        doubtId: data.doubtId,
        authorId: data.authorId,
        text: data.text,
        likes: 0,
        likedBy: [],
        createdAt: new Date(createdAt)
      };
    },

    async addLike(id: string, userId: string): Promise<IReply | null> {
      const reply = await this.findById(id);
      if (!reply) return null;
      if (reply.likedBy.includes(userId)) {
        return null; // Already liked
      }
      const updatedLikedBy = [...reply.likedBy, userId];
      const updatedLikes = reply.likes + 1;
      db.prepare('UPDATE replies SET likes = ?, likedBy = ? WHERE id = ?')
        .run(updatedLikes, JSON.stringify(updatedLikedBy), id);
      return {
        ...reply,
        likes: updatedLikes,
        likedBy: updatedLikedBy
      };
    },

    async countLikesReceived(userId: string): Promise<number> {
      const result = db.prepare('SELECT SUM(likes) as totalLikes FROM replies WHERE authorId = ?').get(userId) as any;
      return result && result.totalLikes ? result.totalLikes : 0;
    }
  },

  chatMessages: {
    async findByUserId(userId: string): Promise<IChatMessage[]> {
      const rows = db.prepare('SELECT * FROM chat_messages WHERE userId = ? ORDER BY createdAt ASC').all(userId) as any[];
      return rows.map(row => ({
        id: row.id,
        userId: row.userId,
        role: row.role as 'user' | 'assistant',
        content: row.content,
        createdAt: new Date(row.createdAt)
      }));
    },

    async create(data: { userId: string; role: 'user' | 'assistant'; content: string }): Promise<IChatMessage> {
      const id = Math.random().toString(36).substring(2, 11);
      const createdAt = new Date().toISOString();
      db.prepare('INSERT INTO chat_messages (id, userId, role, content, createdAt) VALUES (?, ?, ?, ?, ?)')
        .run(id, data.userId, data.role, data.content, createdAt);
      return {
        id,
        userId: data.userId,
        role: data.role,
        content: data.content,
        createdAt: new Date(createdAt)
      };
    }
  }
};
