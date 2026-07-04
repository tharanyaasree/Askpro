import { Response } from 'express';
import { DB, CATEGORIES } from '../models/db.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export async function getCommunityHighlights(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const [openDoubts, helpfulReplies] = await Promise.all([
      DB.doubts.countAll(),
      DB.replies.countAll()
    ]);

    res.status(200).json({
      highlights: {
        openDoubts,
        helpfulReplies,
        yourScore: req.user.creditPoints
      }
    });
  } catch (err: any) {
    console.error('getCommunityHighlights error:', err);
    res.status(500).json({ error: 'Failed to retrieve community highlights.' });
  }
}

export async function getCategories(req: any, res: Response) {
  res.status(200).json({ categories: CATEGORIES });
}

export async function getDoubts(req: any, res: Response) {
  try {
    const { category } = req.query;
    
    // Get doubts from DB, optionally filtered by category
    const doubtsList = await DB.doubts.find({ category });
    
    // For each doubt, enrich with the author's public name and the reply count
    const enrichedDoubts = [];
    for (const d of doubtsList) {
      const author = await DB.users.findById(d.authorId);
      const replyCount = await DB.replies.countRepliesForDoubt(d.id);
      
      enrichedDoubts.push({
        id: d.id,
        title: d.title,
        body: d.body,
        category: d.category,
        createdAt: d.createdAt,
        author: author ? {
          id: author.id,
          name: author.name,
          creditPoints: author.creditPoints
        } : { id: d.authorId, name: "Anonymous Expert", creditPoints: 0 },
        replyCount
      });
    }

    res.status(200).json({ doubts: enrichedDoubts });
  } catch (err: any) {
    console.error("getDoubts error:", err);
    res.status(500).json({ error: "Failed to retrieve doubts." });
  }
}

export async function createDoubt(req: AuthenticatedRequest, res: Response) {
  try {
    const { title, body, category } = req.body;
    
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!title || !body || !category) {
      res.status(400).json({ error: "Please provide title, body, and category." });
      return;
    }

    if (!CATEGORIES.includes(category)) {
      res.status(400).json({ error: "Invalid category selected." });
      return;
    }

    const newDoubt = await DB.doubts.create({
      title,
      body,
      category,
      authorId: req.user.id
    });

    // Fetch author details to return an enriched object
    const author = await DB.users.findById(req.user.id);

    res.status(201).json({
      message: "Doubt posted successfully",
      doubt: {
        id: newDoubt.id,
        title: newDoubt.title,
        body: newDoubt.body,
        category: newDoubt.category,
        createdAt: newDoubt.createdAt,
        replyCount: 0,
        author: author ? {
          id: author.id,
          name: author.name,
          creditPoints: author.creditPoints
        } : { id: req.user.id, name: "You", creditPoints: 0 }
      }
    });
  } catch (err: any) {
    console.error("createDoubt error:", err);
    res.status(500).json({ error: "Failed to post doubt." });
  }
}

export async function getReplies(req: any, res: Response) {
  try {
    const { id: doubtId } = req.params;
    
    const repliesList = await DB.replies.findByDoubtId(doubtId);
    
    const enrichedReplies = [];
    for (const r of repliesList) {
      const author = await DB.users.findById(r.authorId);
      enrichedReplies.push({
        id: r.id,
        doubtId: r.doubtId,
        text: r.text,
        likes: r.likes,
        likedBy: r.likedBy,
        createdAt: r.createdAt,
        author: author ? {
          id: author.id,
          name: author.name,
          creditPoints: author.creditPoints
        } : { id: r.authorId, name: "Anonymous Contributor", creditPoints: 0 }
      });
    }

    res.status(200).json({ replies: enrichedReplies });
  } catch (err: any) {
    console.error("getReplies error:", err);
    res.status(500).json({ error: "Failed to fetch replies." });
  }
}

export async function createReply(req: AuthenticatedRequest, res: Response) {
  try {
    const { id: doubtId } = req.params;
    const { text } = req.body;
    
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!text || text.trim().length === 0) {
      res.status(400).json({ error: "Reply text cannot be empty." });
      return;
    }

    const doubtExists = await DB.doubts.findById(doubtId);
    if (!doubtExists) {
      res.status(404).json({ error: "The doubt you are trying to reply to does not exist." });
      return;
    }

    const newReply = await DB.replies.create({
      doubtId,
      authorId: req.user.id,
      text
    });

    const author = await DB.users.findById(req.user.id);

    res.status(201).json({
      message: "Reply added successfully",
      reply: {
        id: newReply.id,
        doubtId: newReply.doubtId,
        text: newReply.text,
        likes: newReply.likes,
        likedBy: newReply.likedBy,
        createdAt: newReply.createdAt,
        author: author ? {
          id: author.id,
          name: author.name,
          creditPoints: author.creditPoints
        } : { id: req.user.id, name: "You", creditPoints: 0 }
      }
    });
  } catch (err: any) {
    console.error("createReply error:", err);
    res.status(500).json({ error: "Failed to post reply." });
  }
}

export async function likeReply(req: AuthenticatedRequest, res: Response) {
  try {
    const { id: replyId } = req.params;
    
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const currentUserId = req.user.id;
    
    const reply = await DB.replies.findById(replyId);
    if (!reply) {
      res.status(404).json({ error: "Reply not found" });
      return;
    }

    if (reply.authorId === currentUserId) {
      res.status(400).json({ error: "You cannot mark your own reply as helpful." });
      return;
    }

    if (reply.likedBy.includes(currentUserId)) {
      res.status(400).json({ error: "You have already marked this reply as helpful." });
      return;
    }

    // Add like
    const updatedReply = await DB.replies.addLike(replyId, currentUserId);
    if (!updatedReply) {
      res.status(400).json({ error: "Failed to mark as helpful or already marked." });
      return;
    }

    // Award +5 credit points to the reply author
    const authorUser = await DB.users.addPoints(reply.authorId, 5);

    res.status(200).json({
      message: "Reply marked as helpful! +5 credit points awarded to the author.",
      reply: {
        id: updatedReply.id,
        likes: updatedReply.likes,
        likedBy: updatedReply.likedBy
      },
      authorPoints: authorUser ? authorUser.creditPoints : null
    });
  } catch (err: any) {
    console.error("likeReply error:", err);
    res.status(500).json({ error: "Failed to mark reply as helpful." });
  }
}

export async function getLeaderboard(req: any, res: Response) {
  try {
    const { category } = req.query;

    if (!category) {
      // General leaderboard sorted by credit points
      const topUsers = await DB.users.getLeaderboard();
      res.status(200).json({ leaderboard: topUsers });
      return;
    }

    // If category is provided, let's build an expert leaderboard for that category!
    // We will scan all replies, find the doubts they belong to, check if they match the category.
    // If they match, sum up helpful marks (likes) or reply count, and group by user.
    const allDoubts = await DB.doubts.find({ category });
    const doubtIds = allDoubts.map(d => d.id);

    // Compute stats
    const expertStats: { [userId: string]: { name: string; categoryReplies: number; categoryLikes: number; overallPoints: number } } = {};

    for (const doubtId of doubtIds) {
      const replies = await DB.replies.findByDoubtId(doubtId);
      for (const r of replies) {
        if (!expertStats[r.authorId]) {
          const user = await DB.users.findById(r.authorId);
          if (user) {
            expertStats[r.authorId] = {
              name: user.name,
              categoryReplies: 0,
              categoryLikes: 0,
              overallPoints: user.creditPoints
            };
          }
        }
        
        if (expertStats[r.authorId]) {
          expertStats[r.authorId].categoryReplies += 1;
          expertStats[r.authorId].categoryLikes += (r.likes || 0);
        }
      }
    }

    // Convert to list, sort by categoryLikes * 5 + categoryReplies, fallback to overall credit points
    const categoryLeaderboard = Object.keys(expertStats).map(userId => {
      const stats = expertStats[userId];
      const categoryScore = (stats.categoryLikes * 5) + stats.categoryReplies;
      return {
        id: userId,
        name: stats.name,
        categoryScore,
        categoryReplies: stats.categoryReplies,
        categoryLikes: stats.categoryLikes,
        creditPoints: stats.overallPoints // displaying overall as standard
      };
    }).sort((a, b) => b.categoryScore - a.categoryScore).slice(0, 15);

    res.status(200).json({ leaderboard: categoryLeaderboard });
  } catch (err: any) {
    console.error("getLeaderboard error:", err);
    res.status(500).json({ error: "Failed to fetch leaderboard stats." });
  }
}
