import React from 'react';
import { MessageSquare, Calendar, Award } from 'lucide-react';
import { Doubt } from '../types';

interface DoubtCardProps {
  doubt: Doubt;
  onSelect: (doubt: Doubt) => void;
  theme?: 'dark' | 'light';
}

// Helper to get color theme based on category
export function getCategoryStyles(category: string, isLight: boolean) {
  const styles: { [key: string]: { bg: string; text: string; border: string } } = {
    'C Programming': isLight
      ? { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' }
      : { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
    'C++': isLight
      ? { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' }
      : { bg: 'bg-indigo-500/10', text: 'text-indigo-400', border: 'border-indigo-500/30' },
    'Java': isLight
      ? { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' }
      : { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
    'Python': isLight
      ? { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' }
      : { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    'Frontend Development (HTML/CSS/JS/React)': isLight
      ? { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' }
      : { bg: 'bg-pink-500/10', text: 'text-pink-400', border: 'border-pink-500/30' },
    'Backend Development (Node/Express/APIs)': isLight
      ? { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' }
      : { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/30' },
    'Databases (SQL/MongoDB)': isLight
      ? { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' }
      : { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' },
    'Data Structures & Algorithms': isLight
      ? { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' }
      : { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30' },
    'Operating Systems': isLight
      ? { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' }
      : { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
    'Computer Networks': isLight
      ? { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' }
      : { bg: 'bg-teal-500/10', text: 'text-teal-400', border: 'border-teal-500/30' },
    'Placement Aptitude': isLight
      ? { bg: 'bg-lime-50', text: 'text-lime-700', border: 'border-lime-200' }
      : { bg: 'bg-lime-500/10', text: 'text-lime-400', border: 'border-lime-500/30' },
    'Interview Prep / HR Round': isLight
      ? { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' }
      : { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
    'Tools (Git, Docker, VS Code, etc.)': isLight
      ? { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' }
      : { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/30' },
  };

  return styles[category] || { bg: isLight ? 'bg-slate-100' : 'bg-slate-800/40', text: isLight ? 'text-slate-700' : 'text-slate-300', border: isLight ? 'border-slate-200' : 'border-slate-700/60' };
}

export const DoubtCard: React.FC<DoubtCardProps> = ({ doubt, onSelect, theme = 'dark' }) => {
  const isLight = theme === 'light';
  const catStyle = getCategoryStyles(doubt.category, isLight);
  const formattedDate = new Date(doubt.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div
      id={`doubt-card-${doubt.id}`}
      onClick={() => onSelect(doubt)}
      className={`p-6 border rounded-2xl shadow-xl transition-all duration-200 cursor-pointer flex flex-col justify-between ${isLight ? 'bg-white/95 border-slate-200 shadow-[0_12px_30px_rgba(15,23,42,0.06)] hover:border-slate-300' : 'bg-slate-900/50 border-slate-800/80 hover:shadow-indigo-950/20 hover:border-slate-700'}`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className={`px-3 py-1 text-xs font-semibold rounded-lg border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}>
            {doubt.category}
          </span>
          <div className={`flex items-center text-xs gap-1 font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
            <Calendar className="w-3.5 h-3.5" />
            <span>{formattedDate}</span>
          </div>
        </div>

        <h3 className={`text-lg font-bold tracking-tight leading-snug mb-2 font-display transition-colors ${isLight ? 'text-slate-900 hover:text-indigo-600' : 'text-white hover:text-indigo-400'}`}>
          {doubt.title}
        </h3>

        <p className={`text-sm leading-relaxed line-clamp-3 mb-5 whitespace-pre-wrap ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
          {doubt.body}
        </p>
      </div>

      <div className={`flex items-center justify-between border-t pt-4 mt-auto ${isLight ? 'border-slate-200' : 'border-slate-800/60'}`}>
        <div className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-slate-800/80 text-slate-300 border-slate-700'}`}>
            {doubt.author?.name ? doubt.author.name.charAt(0).toUpperCase() : '?'}
          </div>
          <div>
            <p className={`text-xs font-semibold ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
              {doubt.author?.name || 'Anonymous User'}
            </p>
            <div className={`flex items-center gap-1 text-[10px] font-semibold ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`}>
              <Award className="w-3 h-3" />
              <span>{doubt.author?.creditPoints || 0} pts</span>
            </div>
          </div>
        </div>

        <div className={`flex items-center gap-1.5 transition-colors text-sm font-medium ${isLight ? 'text-slate-600 hover:text-indigo-600' : 'text-slate-400 hover:text-indigo-400'}`}>
          <MessageSquare className="w-4 h-4" />
          <span>{doubt.replyCount} {doubt.replyCount === 1 ? 'reply' : 'replies'}</span>
        </div>
      </div>
    </div>
  );
};

export default DoubtCard;
