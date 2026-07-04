import React from 'react';
import { CheckCircle2, Award, Heart } from 'lucide-react';
import { Reply } from '../types';

interface ReplyItemProps {
  reply: Reply;
  currentUserId: string | null;
  onLike: (replyId: string) => void;
  isLiking: boolean;
  theme?: 'dark' | 'light';
}

export const ReplyItem: React.FC<ReplyItemProps> = ({ reply, currentUserId, onLike, isLiking, theme = 'dark' }) => {
  const isOwnReply = currentUserId === reply.author?.id;
  const hasLiked = currentUserId ? reply.likedBy.includes(currentUserId) : false;
  const isLight = theme === 'light';

  // Highlight very helpful replies (e.g., has at least 1 helpful mark)
  const isHighlyHelpful = reply.likes > 0;

  const formattedDate = new Date(reply.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div
      id={`reply-item-${reply.id}`}
      className={`p-5 rounded-2xl border transition-all duration-300 ${
        isHighlyHelpful
          ? isLight
            ? 'bg-amber-50 border-amber-200 shadow-sm shadow-amber-100'
            : 'bg-amber-950/20 border-amber-800/60 shadow-lg shadow-amber-950/20'
          : isLight
            ? 'bg-white border-slate-200'
            : 'bg-slate-900/40 border-slate-800/80'
      }`}
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm border ${
            isHighlyHelpful
              ? isLight
                ? 'bg-amber-100 text-amber-700 border-amber-200'
                : 'bg-amber-900/30 text-amber-200 border-amber-800'
              : isLight
                ? 'bg-slate-100 text-slate-700 border-slate-200'
                : 'bg-slate-800 text-slate-300 border-slate-700'
          }`}>
            {reply.author?.name ? reply.author.name.charAt(0).toUpperCase() : '?'}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                {reply.author?.name || 'Anonymous User'}
              </span>
              {isOwnReply && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium border ${isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                  You
                </span>
              )}
              {isHighlyHelpful && (
                <span className={`flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-md font-semibold border ${isLight ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-amber-900/30 text-amber-300 border-amber-800'}`}>
                  <CheckCircle2 className={`w-3 h-3 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
                  Helpful
                </span>
              )}
            </div>
            <div className={`flex items-center gap-2 text-[11px] font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              <span className={`flex items-center gap-0.5 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`}>
                <Award className="w-3 h-3" />
                {reply.author?.creditPoints || 0} pts
              </span>
              <span>•</span>
              <span>{formattedDate}</span>
            </div>
          </div>
        </div>

        {/* Helpful/Likes button */}
        <button
          id={`like-button-${reply.id}`}
          disabled={isOwnReply || hasLiked || isLiking || !currentUserId}
          onClick={() => onLike(reply.id)}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer ${
            isOwnReply
              ? isLight
                ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-slate-900/30 border-slate-800 text-slate-500 cursor-not-allowed'
              : hasLiked
                ? isLight
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm'
                  : 'bg-emerald-950/40 border-emerald-900/80 text-emerald-400 shadow-sm'
                : isLight
                  ? 'bg-slate-100 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-200 hover:text-slate-900 active:scale-95'
                  : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:border-slate-600 hover:bg-slate-800 hover:text-white active:scale-95'
          }`}
          title={isOwnReply ? 'You cannot like your own answer' : hasLiked ? 'You marked this as helpful' : 'Mark as helpful'}
        >
          <Heart className={`w-3.5 h-3.5 transition-transform duration-200 ${
            hasLiked ? 'fill-emerald-500 text-emerald-500' : isLight ? 'text-slate-500' : 'text-slate-500'
          }`} />
          <span>
            {reply.likes} {reply.likes === 1 ? 'Helpful' : 'Helpful'}
          </span>
        </button>
      </div>

      <p className={`text-sm leading-relaxed whitespace-pre-wrap pl-11 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
        {reply.text}
      </p>
    </div>
  );
};

export default ReplyItem;
