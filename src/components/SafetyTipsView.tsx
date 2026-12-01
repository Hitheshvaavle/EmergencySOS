import { useState } from 'react';
import { AlertTriangle, Check, PhoneCall, ShieldCheck } from 'lucide-react';
import {
  SAFETY_CATEGORIES,
  SAFETY_TIPS,
  type SafetyCategory,
} from '../data/safetyTips';

export function SafetyTipsView() {
  const [activeCategory, setActiveCategory] = useState<SafetyCategory | 'All'>(
    'All',
  );

  const visibleTips =
    activeCategory === 'All'
      ? SAFETY_TIPS
      : SAFETY_TIPS.filter((tip) => tip.category === activeCategory);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Safety Tips &amp; Emergency Preparedness
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Practical personal safety checklists and direct Indian emergency helpline information.
        </p>
      </div>

      {/* India 112 Emergency Information Section */}
      <section
        aria-label="National Emergency Helpline 112"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Emergency Number 112 (India) — Direct Action Required
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>112</strong> is India’s single toll-free Emergency Response Support System (ERSS) for Police, Fire, Ambulance, and Women’s Safety assistance. Always contact emergency services directly by voice call during an active threat.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Related Indian helplines: Police (100) · Fire (101) · Ambulance (108) · Women Helpline (1091 / 181) · Cyber Crime (1930).
          </p>
        </div>

        <a
          href="tel:112"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
        >
          <PhoneCall className="w-4 h-4" />
          Call 112 Now
        </a>
      </section>

      {/* Category Filter Buttons */}
      <div
        role="tablist"
        aria-label="Safety tip categories"
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'All'}
          onClick={() => setActiveCategory('All')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            activeCategory === 'All'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          All Categories
        </button>
        {SAFETY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeCategory === cat
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tips Grid */}
      <div className="grid md:grid-cols-2 gap-5">
        {visibleTips.map((tip) => (
          <article
            key={tip.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
          >
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {tip.category}
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {tip.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {tip.summary}
            </p>
            <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {tip.actions.map((action) => (
                <li
                  key={action}
                  className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
                >
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Remember: Keep your emergency contacts up to date in the My Emergency Contacts section and verify your browser location permissions periodically on the Live Location page.
        </p>
      </div>
    </div>
  );
}
