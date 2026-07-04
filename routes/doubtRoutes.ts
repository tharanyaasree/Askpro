import { Router } from 'express';
import { 
  getDoubts, 
  createDoubt, 
  getReplies, 
  createReply, 
  likeReply, 
  getLeaderboard,
  getCategories,
  getCommunityHighlights
} from '../controllers/doubtController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/categories', getCategories);
router.get('/community-highlights', protect as any, getCommunityHighlights as any);
router.get('/doubts', getDoubts);
router.post('/doubts', protect as any, createDoubt as any);
router.get('/doubts/:id/replies', getReplies);
router.post('/doubts/:id/replies', protect as any, createReply as any);
router.post('/replies/:id/like', protect as any, likeReply as any);
router.get('/leaderboard', getLeaderboard);

export default router;
