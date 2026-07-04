import React, { useState, useEffect } from 'react';
import { 
  Bot, HelpCircle, MessageSquare, Plus, LogOut, 
  User as UserIcon, Trophy, Award, Sparkles, Filter, 
  Send, RefreshCw, X, AlertTriangle, ArrowLeft, Moon, Sun 
} from 'lucide-react';
import { User, Doubt, Reply } from '../types';
import CategorySelector from './CategorySelector';
import DoubtCard from './DoubtCard';
import ReplyItem from './ReplyItem';
import Leaderboard from './Leaderboard';
import Profile from './Profile';

interface HomePageProps {
  user: User;
  token: string;
  onSignOut: () => void;
  escalatedDoubt: { title: string; body: string } | null;
  onClearEscalation: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export default function HomePage({ user, token, onSignOut, escalatedDoubt, onClearEscalation, theme, onToggleTheme }: HomePageProps) {
  const [currentUser, setCurrentUser] = useState<User>(user);
  const [categories, setCategories] = useState<string[]>([]);
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [highlights, setHighlights] = useState({ openDoubts: 0, helpfulReplies: 0, yourScore: user.creditPoints });
  
  // View management
  const [activeDoubt, setActiveDoubt] = useState<Doubt | null>(null);
  const [activeDoubtReplies, setActiveDoubtReplies] = useState<Reply[]>([]);
  const [viewProfileUserId, setViewProfileUserId] = useState<string | null>(null);
  
  // Composer state
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerTitle, setComposerTitle] = useState('');
  const [composerBody, setComposerBody] = useState('');
  const [composerCategory, setComposerCategory] = useState('');
  
  // Action loaders
  const [newReplyText, setNewReplyText] = useState('');
  const [loadingDoubts, setLoadingDoubts] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [isSubmittingDoubt, setIsSubmittingDoubt] = useState(false);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isLikingReplyId, setIsLikingReplyId] = useState<string | null>(null);
  
  // Error notifications
  const [error, setError] = useState<string | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);

  const isLight = theme === 'light';
  const cardClass = isLight
    ? 'bg-white/90 border-slate-200 shadow-[0_16px_40px_rgba(15,23,42,0.08)]'
    : 'bg-slate-900/50 border-slate-800 shadow-xl';
  const panelClass = isLight
    ? 'bg-slate-100/90 border-slate-200 text-slate-800'
    : 'bg-slate-950/40 border-slate-800 text-slate-200';
  const mutedText = isLight ? 'text-slate-700' : 'text-slate-300';
  const softInput = isLight
    ? 'border-slate-300 bg-white text-slate-900 placeholder-slate-500 focus:border-indigo-500'
    : 'border-slate-700 bg-slate-800/40 text-slate-100 placeholder-slate-400 focus:border-indigo-500';

  // Sync Escalated state from Chatbot
  useEffect(() => {
    if (escalatedDoubt) {
      setComposerTitle(escalatedDoubt.title);
      setComposerBody(escalatedDoubt.body);
      setComposerCategory('Other'); // Fallback category
      setIsComposerOpen(true);
      setActiveDoubt(null); // Close active doubt details
      setViewProfileUserId(null); // Back to feed
      onClearEscalation(); // Clear escalation buffer
    }
  }, [escalatedDoubt]);

  const fetchHighlights = async () => {
    try {
      const res = await fetch('/api/community-highlights', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setHighlights(data.highlights || { openDoubts: 0, helpfulReplies: 0, yourScore: currentUser.creditPoints });
      }
    } catch (err) {
      console.error('Failed to load community highlights', err);
    }
  };

  // Fetch initial configuration
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch('/api/categories');
        const data = await res.json();
        if (res.ok) {
          setCategories(data.categories || []);
        }
      } catch (err) {
        console.error("Failed to load categories", err);
      }
    };

    fetchCategories();
    fetchHighlights();
  }, [token]);

  // Fetch doubts list (triggers on category filtering)
  const fetchDoubts = async () => {
    setLoadingDoubts(true);
    setError(null);
    try {
      const url = selectedCategory 
        ? `/api/doubts?category=${encodeURIComponent(selectedCategory)}`
        : '/api/doubts';
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setDoubts(data.doubts || []);
      } else {
        setError(data.error || "Failed to retrieve doubts feed.");
      }
    } catch (err) {
      console.error(err);
      setError("Network connection failed while fetching doubts.");
    } finally {
      setLoadingDoubts(false);
    }
  };

  useEffect(() => {
    fetchDoubts();
  }, [selectedCategory]);

  // Fetch user profile stats periodically to keep points in sync
  const fetchMyProfileInfo = async () => {
    try {
      const res = await fetch('/api/users/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentUser(data.user);
        fetchHighlights();
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMyProfileInfo();
  }, [activeDoubtReplies]); // Refetch points if replies modify

  // Fetch replies when selecting a doubt
  const handleSelectDoubt = async (doubt: Doubt) => {
    setActiveDoubt(doubt);
    setViewProfileUserId(null); // Close profile view if open
    setLoadingReplies(true);
    setReplyError(null);
    try {
      const res = await fetch(`/api/doubts/${doubt.id}/replies`);
      const data = await res.json();
      if (res.ok) {
        setActiveDoubtReplies(data.replies || []);
      } else {
        setReplyError(data.error || "Failed to load replies.");
      }
    } catch (err) {
      console.error(err);
      setReplyError("Failed to connect to replies API.");
    } finally {
      setLoadingReplies(false);
    }
  };

  // Create new doubt
  const handleCreateDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    setComposerError(null);

    if (!composerTitle.trim() || !composerBody.trim() || !composerCategory) {
      setComposerError("All fields are required. Please select a valid category.");
      return;
    }

    setIsSubmittingDoubt(true);
    try {
      const res = await fetch('/api/doubts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: composerTitle.trim(),
          body: composerBody.trim(),
          category: composerCategory
        })
      });

      const data = await res.json();

      if (res.ok) {
        // Prepend new doubt to feed, reset composer
        setDoubts(prev => [data.doubt, ...prev]);
        fetchHighlights();
        setComposerTitle('');
        setComposerBody('');
        setComposerCategory('');
        setIsComposerOpen(false);
        fetchMyProfileInfo(); // Update points if needed
      } else {
        setComposerError(data.error || "Failed to post doubt.");
      }
    } catch (err) {
      console.error(err);
      setComposerError("Network issue while posting doubt.");
    } finally {
      setIsSubmittingDoubt(false);
    }
  };

  // Post reply/answer
  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoubt || !newReplyText.trim() || isSubmittingReply) return;

    setReplyError(null);
    setIsSubmittingReply(true);

    try {
      const res = await fetch(`/api/doubts/${activeDoubt.id}/replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ text: newReplyText.trim() })
      });
      const data = await res.json();

      if (res.ok) {
        // Add reply, update counts locally
        setActiveDoubtReplies(prev => [...prev, data.reply]);
        fetchHighlights();
        setNewReplyText('');
        
        // Update replyCount on the doubts feed locally
        setDoubts(prev => prev.map(d => {
          if (d.id === activeDoubt.id) {
            return { ...d, replyCount: d.replyCount + 1 };
          }
          return d;
        }));
      } else {
        setReplyError(data.error || "Failed to submit reply.");
      }
    } catch (err) {
      console.error(err);
      setReplyError("Network issue while submitting reply.");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // Like / Mark reply as helpful
  const handleLikeReply = async (replyId: string) => {
    if (isLikingReplyId) return;
    setIsLikingReplyId(replyId);

    try {
      const res = await fetch(`/api/replies/${replyId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();

      if (res.ok) {
        // Update reply state
        setActiveDoubtReplies(prev => prev.map(r => {
          if (r.id === replyId) {
            return {
              ...r,
              likes: data.reply.likes,
              likedBy: data.reply.likedBy,
              // Keep author info, update author points
              author: {
                ...r.author,
                creditPoints: data.authorPoints !== null ? data.authorPoints : r.author.creditPoints
              }
            };
          }
          return r;
        }));

        // Trigger header refresh to synchronize current user credit points if they liked someone else's reply
        fetchMyProfileInfo();
      } else {
        alert(data.error || "Failed to mark reply as helpful.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error updating reply status.");
    } finally {
      setIsLikingReplyId(null);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col font-sans hero-glow transition-colors ${isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#0B0F1A] text-slate-200'}`}>
      
      {/* Premium Top Navigation Bar */}
      <header className={`backdrop-blur-md border-b sticky top-0 z-40 ${isLight ? 'bg-white/80 border-slate-200' : 'bg-[#0B0F1A]/80 border-slate-800'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo */}
          <div 
            onClick={() => { setActiveDoubt(null); setViewProfileUserId(null); setIsComposerOpen(false); }}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-950/40">
              <Bot className="w-5 h-5 animate-pulse-soft" />
            </div>
            <span className={`text-xl font-black font-display tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>AskPro</span>
          </div>

          {/* Nav Actions / User points */}
          <div className="flex items-center gap-4">
            
            {/* User points pill */}
            <button
              type="button"
              onClick={onToggleTheme}
              className={`rounded-full border p-2 transition-colors ${isLight ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200' : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'}`}
              title="Toggle theme"
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <div 
              onClick={() => setViewProfileUserId(currentUser.id)}
              className={`flex items-center gap-2 border px-3.5 py-1.5 rounded-full cursor-pointer transition-colors ${isLight ? 'bg-indigo-50 border-indigo-200 hover:bg-indigo-100' : 'bg-indigo-500/10 border-indigo-500/20 hover:bg-indigo-500/15'}`}
              title="View my statistics and rank"
            >
              <Award className="w-4 h-4 text-indigo-400" />
              <span className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                {currentUser.name}
              </span>
              <span className="text-[10px] bg-indigo-500 text-white font-black px-2 py-0.5 rounded-full">
                {currentUser.creditPoints} pts
              </span>
            </div>

            {/* Profile Action button */}
            <button
              id="btn-nav-profile"
              onClick={() => setViewProfileUserId(viewProfileUserId === currentUser.id ? null : currentUser.id)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                viewProfileUserId === currentUser.id 
                  ? "bg-indigo-600 border-indigo-600 text-white" 
                  : isLight
                    ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750 hover:text-white"
              }`}
              title="My Profile"
            >
              <UserIcon className="w-4 h-4" />
            </button>

            {/* Logout button */}
            <button
              id="btn-nav-logout"
              onClick={onSignOut}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${isLight ? 'border-slate-200 text-slate-500 hover:text-red-500 hover:border-red-200 hover:bg-red-50' : 'border-slate-700 text-slate-400 hover:text-red-400 hover:border-red-900/50 hover:bg-red-950/20'}`}
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Toggleable Profile View */}
        {viewProfileUserId ? (
          <div className="max-w-3xl mx-auto">
            <Profile 
              userId={viewProfileUserId === currentUser.id ? null : viewProfileUserId} 
              onBack={() => setViewProfileUserId(null)} 
              token={token} 
              theme={theme}
            />
          </div>
        ) : (
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left 2/3: Feed and composer */}
            <div className="lg:col-span-2 space-y-6">

              <div className={`rounded-[30px] border p-5 sm:p-6 shadow-sm relative overflow-hidden ${cardClass} ${isLight ? 'bg-gradient-to-br from-white via-slate-50 to-indigo-50/90' : 'bg-slate-900/65'}`}>
                <div className={`absolute inset-0 bg-gradient-to-r ${isLight ? 'from-indigo-500/8 to-transparent' : 'from-indigo-500/10 to-transparent'}`}></div>
                <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-2xl">
                    <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] ${isLight ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-indigo-500/20 bg-indigo-500/10 text-indigo-300'}`}>
                      <Sparkles className="w-3.5 h-3.5" />
                      Community Highlights
                    </div>
                    <h2 className={`mt-3 text-2xl font-bold font-display tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      Learn faster with clear solutions and peer support.
                    </h2>
                    <p className={`mt-2 text-sm max-w-2xl ${mutedText}`}>
                      Ask doubts, share solutions, and climb the leaderboard with every helpful reply.
                    </p>
                  </div>
                  <div className={`flex flex-wrap gap-2 text-[11px] font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span className={`rounded-full border px-3 py-1 ${isLight ? 'border-slate-200 bg-white/90' : 'border-slate-700 bg-slate-900/70'}`}>Peer-powered help</span>
                    <span className={`rounded-full border px-3 py-1 ${isLight ? 'border-slate-200 bg-white/90' : 'border-slate-700 bg-slate-900/70'}`}>Skill badges</span>
                    <span className={`rounded-full border px-3 py-1 ${isLight ? 'border-slate-200 bg-white/90' : 'border-slate-700 bg-slate-900/70'}`}>Fast feedback</span>
                  </div>
                </div>

                <div className="relative mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className={`rounded-2xl border p-3 ${isLight ? 'border-slate-200 bg-white/90' : 'border-slate-800 bg-slate-950/70'}`}>
                    <p className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{highlights.openDoubts}</p>
                    <p className={`text-[11px] uppercase tracking-[0.2em] ${mutedText}`}>Open doubts</p>
                  </div>
                  <div className={`rounded-2xl border p-3 ${isLight ? 'border-slate-200 bg-white/90' : 'border-slate-800 bg-slate-950/70'}`}>
                    <p className={`text-xl font-black ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`}>{highlights.helpfulReplies}</p>
                    <p className={`text-[11px] uppercase tracking-[0.2em] ${mutedText}`}>Helpful replies</p>
                  </div>
                  <div className={`rounded-2xl border p-3 ${isLight ? 'border-slate-200 bg-white/90' : 'border-slate-800 bg-slate-950/70'}`}>
                    <p className={`text-xl font-black ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`}>{highlights.yourScore}</p>
                    <p className={`text-[11px] uppercase tracking-[0.2em] ${mutedText}`}>Your score</p>
                  </div>
                </div>

              </div>

              {/* Doubt Details Pane */}
              {activeDoubt ? (
                <div id="active-doubt-detail-pane" className={`rounded-2xl border p-6 shadow-xl space-y-6 ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800'}`}>
                  
                  {/* Back to feed header */}
                  <div className={`flex items-center justify-between border-b pb-4 ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                    <button
                      id="btn-back-to-feed"
                      onClick={() => setActiveDoubt(null)}
                      className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer ${isLight ? 'text-slate-600 hover:text-indigo-600' : 'text-slate-400 hover:text-indigo-400'}`}
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Feed</span>
                    </button>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${isLight ? 'bg-indigo-50 border border-indigo-200 text-indigo-700' : 'bg-indigo-500/15 border border-indigo-500/20 text-indigo-300'}`}>
                      {activeDoubt.category}
                    </span>
                  </div>

                  {/* Doubt Header */}
                  <div>
                    <h2 className={`text-xl font-bold tracking-tight mb-2 font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {activeDoubt.title}
                    </h2>
                    
                    {/* Doubt Author credentials */}
                    <div className="flex items-center gap-2.5 mt-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                        {activeDoubt.author?.name ? activeDoubt.author.name.charAt(0).toUpperCase() : '?'}
                      </div>
                      <div>
                        <p 
                          onClick={() => setViewProfileUserId(activeDoubt.author.id)}
                          className={`text-xs font-bold transition-colors cursor-pointer ${isLight ? 'text-slate-800 hover:text-indigo-600' : 'text-slate-200 hover:text-indigo-400'}`}
                        >
                          {activeDoubt.author?.name || "Anonymous User"}
                        </p>
                        <p className={`text-[10px] font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          Expert Score: <span className="text-indigo-400 font-bold">{activeDoubt.author?.creditPoints || 0} pts</span> • Asked on {new Date(activeDoubt.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Doubt Body */}
                  <p className={`text-sm leading-relaxed whitespace-pre-wrap border-b pb-6 ${isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-800'}`}>
                    {activeDoubt.body}
                  </p>

                  {/* Replies List */}
                  <div className="space-y-4">
                    <h3 className={`text-sm font-bold uppercase tracking-wider font-mono ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      Solutions & Explanations ({activeDoubtReplies.length})
                    </h3>

                    {loadingReplies ? (
                      <div className="text-center py-6">
                        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                        <span className="text-xs font-mono text-slate-400">Loading replies...</span>
                      </div>
                    ) : activeDoubtReplies.length === 0 ? (
                      <div className={`text-center py-8 border border-dashed rounded-2xl ${isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-950/40 border-slate-800 text-slate-500'}`}>
                        <MessageSquare className={`w-8 h-8 mx-auto mb-1.5 ${isLight ? 'text-slate-500' : 'text-slate-700'}`} />
                        <p className="text-xs font-medium">No answers yet. Share your expertise and solve this doubt!</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {activeDoubtReplies.map((reply) => (
                          <ReplyItem
                            key={reply.id}
                            reply={reply}
                            currentUserId={currentUser.id}
                            onLike={handleLikeReply}
                            isLiking={isLikingReplyId === reply.id}
                            theme={theme}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Reply Composer Form */}
                  <div className="border-t border-slate-800/80 pt-6 mt-6">
                    <form onSubmit={handlePostReply} className="space-y-3">
                      <textarea
                        id="reply-textarea"
                        required
                        rows={3}
                        value={newReplyText}
                        onChange={(e) => setNewReplyText(e.target.value)}
                        placeholder="Explain your solution, provide code snippets, or share debugging tips..."
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${softInput}`}
                      ></textarea>
                      
                      {replyError && (
                        <div className="p-3 bg-red-955/40 border border-red-900 text-red-200 text-xs rounded-xl flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                          <span>{replyError}</span>
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          id="btn-submit-reply"
                          type="submit"
                          disabled={isSubmittingReply || !newReplyText.trim()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isSubmittingReply ? (
                             <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Submit Solution</span>
                        </button>
                      </div>
                    </form>
                  </div>

                </div>
              ) : (
                <>
                  {/* Inline Composer Trigger Panel */}
                  {!isComposerOpen ? (
                    <div 
                      onClick={() => setIsComposerOpen(true)}
                      className={`rounded-2xl border p-5 shadow-xl flex items-center justify-between gap-4 cursor-pointer transition-all ${isLight ? 'bg-white border-slate-200 hover:border-slate-300' : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-lg shadow-sm">
                          <Plus className="w-5 h-5" />
                        </div>
                        <div>
                          <p className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>Stuck on a problem?</p>
                          <p className={`text-xs ${mutedText}`}>Ask the AskPro community and resolve your doubts instantly</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold bg-indigo-600 text-white px-3.5 py-2 rounded-xl shadow">
                        Post a Doubt
                      </span>
                    </div>
                  ) : (
                    /* Detailed Doubt Composer Form */
                    <div id="doubt-composer-pane" className={`rounded-2xl border p-6 shadow-xl space-y-4 ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800'}`}>
                      <div className={`flex items-center justify-between border-b pb-3 mb-1 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                        <h3 className={`text-base font-bold tracking-tight font-display flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          <HelpCircle className="w-5 h-5 text-indigo-400" />
                          <span>Compose New Doubt</span>
                        </h3>
                        <button 
                          onClick={() => { setIsComposerOpen(false); setComposerError(null); }}
                          className={`p-1 rounded-lg transition-colors cursor-pointer ${isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <form onSubmit={handleCreateDoubt} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="md:col-span-2">
                            <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${mutedText}`}>Doubt Title</label>
                            <input
                              id="comp-title"
                              type="text"
                              required
                              value={composerTitle}
                              onChange={(e) => setComposerTitle(e.target.value)}
                              placeholder="Describe your doubt in short (e.g. Segfault on array traversal in C++)"
                              className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${softInput}`}
                            />
                          </div>
                          <div>
                            <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${mutedText}`}>Category Section</label>
                            <select
                              id="comp-category"
                              required
                              value={composerCategory}
                              onChange={(e) => setComposerCategory(e.target.value)}
                              className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${softInput}`}
                            >
                              <option value="" className={isLight ? 'bg-white text-slate-900' : 'bg-slate-900 text-slate-100'}>
                                Select Category
                              </option>
                              {categories.map(c => (
                                <option key={c} value={c} className={isLight ? 'bg-white text-slate-900' : 'bg-slate-900 text-slate-100'}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${mutedText}`}>Doubt Explanation & Code</label>
                          <textarea
                            id="comp-body"
                            required
                            rows={5}
                            value={composerBody}
                            onChange={(e) => setComposerBody(e.target.value)}
                            placeholder="State what you are trying to do, expected outcome, and the exact error. Paste compiler error logs and code snippets."
                            className="w-full px-3.5 py-2.5 border border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-800/40 text-slate-200 placeholder-slate-500"
                          ></textarea>
                        </div>

                        {composerError && (
                          <div className="p-3 bg-red-955/40 border border-red-900 text-red-200 text-xs rounded-xl flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                            <span>{composerError}</span>
                          </div>
                        )}

                        <div className="flex justify-end gap-3.5">
                          <button
                            type="button"
                            onClick={() => { setIsComposerOpen(false); setComposerError(null); }}
                            className={`px-4 py-2.5 text-xs font-bold border rounded-xl cursor-pointer ${isLight ? 'border-slate-200 text-slate-700 hover:bg-slate-100' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}
                          >
                            Cancel
                          </button>
                          <button
                            id="comp-submit"
                            type="submit"
                            disabled={isSubmittingDoubt}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isSubmittingDoubt ? (
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            <span>Post Doubt to Feed</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Header / Horizontal filters */}
                  <div className="space-y-4">
                    <div className={`flex items-center justify-between border-b pb-3 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                      <div className={`flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                        <Filter className={`w-4 h-4 ${isLight ? 'text-slate-500' : 'text-slate-500'}`} />
                        <span className="text-sm font-bold uppercase tracking-wider font-mono">Doubt Forum</span>
                      </div>
                      
                      <button
                        onClick={fetchDoubts}
                        disabled={loadingDoubts}
                        className={`p-1 rounded-lg cursor-pointer transition-colors ${isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600' : 'text-slate-400 hover:bg-slate-850 hover:text-indigo-400'}`}
                        title="Reload doubts feed"
                      >
                        <RefreshCw className={`w-4 h-4 ${loadingDoubts ? 'animate-spin' : ''}`} />
                      </button>
                    </div>

                    <CategorySelector
                      categories={categories}
                      selectedCategory={selectedCategory}
                      onSelectCategory={setSelectedCategory}
                      showAllOption={true}
                      theme={theme}
                    />
                  </div>

                  {/* Doubts Feed */}
                  {loadingDoubts ? (
                    <div className={`text-center py-16 border rounded-2xl ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/30 border-slate-800/80'}`}>
                      <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <span className={`text-xs font-semibold font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Synchronizing forum feed...</span>
                    </div>
                  ) : doubts.length === 0 ? (
                    <div className={`text-center py-16 border rounded-2xl p-8 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-900/30 border-slate-800/80 text-slate-500'}`}>
                      <HelpCircle className={`w-12 h-12 mx-auto mb-2 ${isLight ? 'text-slate-500' : 'text-slate-700'}`} />
                      <p className={`text-sm font-semibold ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>No doubts found in this category.</p>
                      <p className={`text-xs mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Be the first to post a doubt and resolve it!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {doubts.map((doubt) => (
                        <DoubtCard
                          key={doubt.id}
                          doubt={doubt}
                          onSelect={handleSelectDoubt}
                          theme={theme}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}

            </div>

            {/* Right 1/3: Sidebar Leaderboard & stats */}
            <div className="lg:col-span-1 space-y-6">
              
              {/* Leaderboard panel */}
              <Leaderboard 
                categories={categories} 
                currentUserId={currentUser.id} 
                onSelectUser={(uid) => setViewProfileUserId(uid)} 
                theme={theme}
              />
              
              {/* Mentorship Tips Panel */}
              <div className={`p-6 rounded-2xl shadow-xl space-y-4 border ${isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-950/40 border-slate-800 text-slate-200'}`}>
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-indigo-400" />
                  <h4 className="text-sm font-bold tracking-tight font-display">AskPro Mentor Program</h4>
                </div>
                <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Earn points by helping peers debug code! When your answer is marked helpful by a student, you receive <span className="text-indigo-400 font-bold">+5 credit points</span>. Points directly indicate your rank on the expert leaderboard.
                </p>
                <div className={`border-t pt-3 flex items-center justify-between text-[11px] font-mono ${isLight ? 'border-slate-200 text-slate-600' : 'border-slate-850 text-slate-400'}`}>
                  <span>Helpful Reply</span>
                  <span className="text-emerald-400 font-bold">+5 pts</span>
                </div>
              </div>

            </div>

          </div>
        )}
      </main>

    </div>
  );
}
