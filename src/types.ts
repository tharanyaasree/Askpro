export interface User {
  id: string;
  name: string;
  email: string;
  creditPoints: number;
  createdAt?: string;
}

export interface Doubt {
  id: string;
  title: string;
  body: string;
  category: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    creditPoints: number;
  };
  replyCount: number;
}

export interface Reply {
  id: string;
  doubtId: string;
  text: string;
  likes: number;
  likedBy: string[];
  createdAt: string;
  author: {
    id: string;
    name: string;
    creditPoints: number;
  };
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface ProfileStats {
  doubtsPosted: number;
  repliesGiven: number;
  helpfulMarksReceived: number;
  categoryBreakdown: Array<{
    category: string;
    count: number;
  }>;
}
