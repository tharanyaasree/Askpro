import React, { useState, useEffect } from 'react';
import { Trophy, Award, MessageSquare, Heart, RefreshCw } from 'lucide-react';
import CategorySelector from './CategorySelector';

interface LeaderboardUser {
  id: string;
  name: string;
  creditPoints: number;
  categoryScore?: number;
  categoryReplies?: number;
  categoryLikes?: number;
}

interface LeaderboardProps {
  categories: string[];
  onSelectUser: (userId: string) => void;
  currentUserId: string | null;
  theme?: 'dark' | 'light';
}

export default function Leaderboard({ categories, onSelectUser, currentUserId, theme = 'dark' }: LeaderboardProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLight = theme === 'light';

  const fetchLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = selectedCategory
        ? `/api/leaderboard?category=${encodeURIComponent(selectedCategory)}`
        : '/api/leaderboard';
      const res = await fetch(url);
      const data = await res.json();

      if (res.ok) {
        setUsers(data.leaderboard || []);
      } else {
        setError(data.error || 'Failed to load leaderboard');
      }
    } catch (err) {
      console.error(err);
      setError('Network error loading leaderboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [selectedCategory]);

  return (
    <div id="leaderboard-section" className={`border rounded-2xl shadow-xl p-6 ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800'}`}>
      <div className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 mb-5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shadow-md ${isLight ? 'bg-amber-50 border-amber-200 text-amber-600 shadow-amber-100/60' : 'bg-amber-500/10 border-amber-500/20 text-amber-400 shadow-amber-950/20'}`}>
            <Trophy className="w-5.5 h-5.5" />
          </div>
          <div>
            <h2 className={`text-xl font-bold tracking-tight font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>Expert Leaderboard</h2>
            <p className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Top answering experts & peer mentors</p>
          </div>
        </div>

        <button
          onClick={fetchLeaderboard}
          disabled={loading}
          className={`flex items-center gap-1.5 text-xs font-semibold border px-3 py-1.5 rounded-full transition-colors cursor-pointer ${isLight ? 'text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200' : 'text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20'}`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Category selector */}
      <div className="mb-6">
        <p className={`text-xs font-bold uppercase tracking-wider mb-2 font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Filter by Expertise Category</p>
        <CategorySelector
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          showAllOption={true}
          theme={theme}
        />
      </div>

      {error && (
        <div className={`p-4 rounded-xl text-sm mb-4 border ${isLight ? 'bg-red-50 border-red-200 text-red-700' : 'bg-red-950/40 border-red-900 text-red-200'}`}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <span className={`text-sm font-semibold font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Ranking experts...</span>
        </div>
      ) : users.length === 0 ? (
        <div className={`text-center py-12 border border-dashed rounded-2xl ${isLight ? 'text-slate-600 border-slate-200 bg-slate-50' : 'text-slate-500 border-slate-800 bg-slate-900/20'}`}>
          <Trophy className={`w-10 h-10 mx-auto mb-2 ${isLight ? 'text-slate-500' : 'text-slate-700'}`} />
          <p className="text-sm font-medium">No replies recorded for this category yet.</p>
          <p className={`text-xs mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Be the first to answer a doubt in this section and rank up!</p>
        </div>
      ) : (
        <div className={`overflow-hidden border rounded-2xl ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b text-[11px] font-bold uppercase tracking-wider font-mono ${isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-850/60 border-slate-800 text-slate-400'}`}>
                <th className="py-3.5 px-4 text-center w-14">Rank</th>
                <th className="py-3.5 px-4">Expert</th>
                {selectedCategory && (
                  <>
                    <th className="py-3.5 px-4 text-center">Section Replies</th>
                    <th className="py-3.5 px-4 text-center">Section Helpful</th>
                  </>
                )}
                <th className="py-3.5 px-4 text-right pr-6">Credit Points</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800'}`}>
              {users.map((user, idx) => {
                const rank = idx + 1;
                const isCurrent = user.id === currentUserId;

                let rankBadge = <span className={`font-mono font-bold ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>{rank}</span>;
                if (rank === 1) {
                  rankBadge = <span className={`w-6 h-6 rounded-full font-bold flex items-center justify-center text-xs border mx-auto ${isLight ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>🥇</span>;
                } else if (rank === 2) {
                  rankBadge = <span className={`w-6 h-6 rounded-full font-bold flex items-center justify-center text-xs border mx-auto ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>🥈</span>;
                } else if (rank === 3) {
                  rankBadge = <span className={`w-6 h-6 rounded-full font-bold flex items-center justify-center text-xs border mx-auto ${isLight ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-orange-500/10 text-orange-400 border-orange-500/20'}`}>🥉</span>;
                }

                return (
                  <tr
                    key={user.id}
                    id={`leaderboard-row-${user.id}`}
                    className={`transition-colors ${isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-800/30'} ${isCurrent ? (isLight ? 'bg-indigo-50' : 'bg-indigo-500/5') : ''}`}
                  >
                    <td className="py-4 px-4 text-center">{rankBadge}</td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => onSelectUser(user.id)}
                        className={`text-left font-bold text-sm transition-colors cursor-pointer flex items-center gap-2 ${isLight ? 'text-slate-800 hover:text-indigo-600' : 'text-slate-200 hover:text-indigo-400'}`}
                      >
                        <span>{user.name}</span>
                        {isCurrent && (
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold border ${isLight ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'}`}>
                            You
                          </span>
                        )}
                      </button>
                    </td>

                    {selectedCategory && (
                      <>
                        <td className={`py-4 px-4 text-center font-mono text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          <div className="flex items-center justify-center gap-1">
                            <MessageSquare className={`w-3.5 h-3.5 ${isLight ? 'text-slate-500' : 'text-slate-600'}`} />
                            <span>{user.categoryReplies || 0}</span>
                          </div>
                        </td>
                        <td className={`py-4 px-4 text-center font-mono text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          <div className="flex items-center justify-center gap-1">
                            <Heart className={`w-3.5 h-3.5 ${isLight ? 'text-rose-500' : 'text-rose-500 fill-rose-500/10'}`} />
                            <span>{user.categoryLikes || 0}</span>
                          </div>
                        </td>
                      </>
                    )}

                    <td className="py-4 px-4 text-right pr-6">
                      <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${isLight ? 'bg-indigo-50 border border-indigo-200 text-indigo-700' : 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shadow-indigo-950/25'}`}>
                        <Award className="w-3.5 h-3.5" />
                        <span>{user.creditPoints} pts</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
