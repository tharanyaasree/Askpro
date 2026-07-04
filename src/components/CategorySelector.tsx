import React from 'react';

interface CategorySelectorProps {
  categories: string[];
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  showAllOption?: boolean;
  theme?: 'dark' | 'light';
}

export default function CategorySelector({
  categories,
  selectedCategory,
  onSelectCategory,
  showAllOption = true,
  theme = 'dark'
}: CategorySelectorProps) {
  const isLight = theme === 'light';
  const baseButton = isLight
    ? 'bg-white border-slate-300 text-slate-800 hover:border-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 shadow-sm'
    : 'bg-slate-800 border-slate-600 text-slate-100 hover:border-cyan-400 hover:text-white hover:bg-slate-700 shadow-sm';
  const selectedButton = isLight
    ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm shadow-indigo-200'
    : 'bg-gradient-to-r from-indigo-500 to-cyan-500 border-indigo-400 text-white font-bold shadow-lg shadow-indigo-950/50';

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-3 pt-1 scrollbar-none scroll-smooth">
      {showAllOption && (
        <button
          id="cat-selector-all"
          onClick={() => onSelectCategory(null)}
          className={`flex-shrink-0 px-4 py-2 text-xs font-semibold rounded-xl border transition-all duration-200 cursor-pointer ${
            selectedCategory === null ? selectedButton : baseButton
          }`}
        >
          All Categories
        </button>
      )}

      {categories.map((cat) => {
        const isSelected = selectedCategory === cat;
        return (
          <button
            key={cat}
            id={`cat-selector-${cat.replace(/\s+/g, '-').toLowerCase()}`}
            onClick={() => onSelectCategory(cat)}
            className={`flex-shrink-0 px-4 py-2 text-xs font-semibold rounded-xl border transition-all duration-200 cursor-pointer ${
              isSelected ? selectedButton : baseButton
            }`}
          >
            {cat}
          </button>
        );
      })}
    </div>
  );
}
