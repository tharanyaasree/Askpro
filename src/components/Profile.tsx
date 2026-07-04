import React, { useState, useEffect } from 'react';
import { Award, HelpCircle, MessageSquare, Heart, ArrowLeft, Shield, Calendar } from 'lucide-react';
import { User, ProfileStats } from '../types';

interface ProfileProps {
  userId: string | null; // null means "logged-in user"
  onBack?: () => void;
  token: string;
  theme?: 'dark' | 'light';
}

export function getExpertBadge(points: number, isLight: boolean) {
  if (points >= 300) return { title: 'Grandmaster Mentor', color: isLight ? 'bg-red-50 text-red-700 border-red-200' : 'bg-red-500/15 text-red-300 border-red-500/30' };
  if (points >= 150) return { title: 'Expert Tutor', color: isLight ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
  if (points >= 50) return { title: 'Apprentice peer', color: isLight ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' };
  return { title: 'Novice Scholar', color: isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-slate-800 text-slate-300 border-slate-700' };
}

export default function Profile({ userId, onBack, token, theme = 'dark' }: ProfileProps) {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isLight = theme === 'light';

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const url = userId
          ? `/api/users/me?userId=${userId}`
          : '/api/users/me';

        const res = await fetch(url, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();

        if (res.ok) {
          setUser(data.user);
          setStats(data.stats);
        } else {
          setError(data.error || 'Failed to load profile details.');
        }
      } catch (err) {
        console.error(err);
        setError('Network error loading profile details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId, token]);

  if (loading) {
    return (
      <div id="profile-loading" className={`flex flex-col items-center justify-center py-16 border rounded-2xl p-6 gap-3 ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800'}`}>
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <span className={`text-sm font-semibold font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Loading profile...</span>
      </div>
    );
  }

  if (error || !user || !stats) {
    return (
      <div id="profile-error" className={`border rounded-2xl p-6 text-center max-w-lg mx-auto ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800'}`}>
        <p className={`font-medium mb-4 ${isLight ? 'text-red-600' : 'text-red-400'}`}>{error || 'Unable to display profile.'}</p>
        {onBack && (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        )}
      </div>
    );
  }

  const badge = getExpertBadge(user.creditPoints, isLight);
  const formattedDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long'
  }) : 'Recently';

  const maxCategoryCount = stats.categoryBreakdown.length > 0
    ? Math.max(...stats.categoryBreakdown.map(c => c.count))
    : 1;

  return (
    <div id="profile-section" className="space-y-6">
      {onBack && (
        <button
          onClick={onBack}
          className={`inline-flex items-center gap-2 text-sm font-semibold transition-colors cursor-pointer ${isLight ? 'text-slate-600 hover:text-indigo-600' : 'text-slate-400 hover:text-indigo-400'}`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Feed</span>
        </button>
      )}

      {/* Main Card */}
      <div className={`border rounded-2xl shadow-xl p-6 relative overflow-hidden ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800'}`}>
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl -mr-12 -mt-12"></div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white font-bold text-2xl flex items-center justify-center shadow-md">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className={`text-2xl font-bold tracking-tight font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>{user.name}</h2>
                <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${badge.color}`}>
                  {badge.title}
                </span>
              </div>
              <p className={`text-xs mt-1 font-mono flex items-center gap-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Joined {formattedDate}</span>
              </p>
            </div>
          </div>

          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl md:self-center self-start shadow-md border ${isLight ? 'bg-amber-50 border-amber-200' : 'bg-amber-500/10 border-amber-500/20'}`}>
            <Award className={`w-6 h-6 ${isLight ? 'text-amber-600 fill-amber-600/10' : 'text-amber-400 fill-amber-400/10'}`} />
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-wider font-mono ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>Expertise Credit</p>
              <p className={`text-lg font-bold font-display leading-none ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>{user.creditPoints} points</p>
            </div>
          </div>
        </div>

        <div className={`grid grid-cols-3 gap-4 mt-8 border-t pt-6 ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
          <div className={`text-center p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-800/50'}`}>
            <HelpCircle className={`w-5 h-5 mx-auto mb-1.5 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />
            <p className={`text-lg font-bold font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>{stats.doubtsPosted}</p>
            <p className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Doubts Asked</p>
          </div>

          <div className={`text-center p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-800/50'}`}>
            <MessageSquare className={`w-5 h-5 mx-auto mb-1.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
            <p className={`text-lg font-bold font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>{stats.repliesGiven}</p>
            <p className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Replies Contributed</p>
          </div>

          <div className={`text-center p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-800/50'}`}>
            <Heart className={`w-5 h-5 mx-auto mb-1.5 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />
            <p className={`text-lg font-bold font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>{stats.helpfulMarksReceived}</p>
            <p className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Helpful Marks</p>
          </div>
        </div>
      </div>

      <div className={`border rounded-2xl shadow-xl p-6 ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800'}`}>
        <div className={`flex items-center gap-2 mb-5 border-b pb-4 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
          <Shield className={`w-5 h-5 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />
          <h3 className={`text-lg font-bold tracking-tight font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>Specializations & Contributions</h3>
        </div>

        {stats.categoryBreakdown.length === 0 ? (
          <div className={`text-center py-8 text-sm ${isLight ? 'text-slate-600' : 'text-slate-500'}`}>
            <MessageSquare className={`w-10 h-10 mx-auto mb-2 ${isLight ? 'text-slate-500' : 'text-slate-700'}`} />
            <p>No categorised replies posted yet.</p>
            <p className="text-xs mt-1">Answer doubts in specific sections to build your specialization chart!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {stats.categoryBreakdown.map((item, index) => {
              const percentage = (item.count / maxCategoryCount) * 100;
              return (
                <div key={index} id={`category-breakdown-${index}`} className="space-y-1">
                  <div className={`flex items-center justify-between text-xs font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span>{item.category}</span>
                    <span className={`font-mono ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`}>{item.count} {item.count === 1 ? 'reply' : 'replies'}</span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-100' : 'bg-slate-800'}`}>
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
