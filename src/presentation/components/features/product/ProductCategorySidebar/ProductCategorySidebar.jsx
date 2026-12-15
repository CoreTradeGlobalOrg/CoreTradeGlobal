'use client';

/**
 * ProductCategorySidebar
 *
 * Category + Country navigation sidebar for the All Products page, also
 * used on /requests (pass `allLabel` for the "all" entry and
 * `accent="blue"`: RFQ surfaces are always blue).
 * - Fetches parent + sub categories on mount
 * - Provides search boxes to filter categories and countries client-side
 * - Highlights the active category/country with an accent left border
 * - Calls onCategorySelect(categoryId) and onCountrySelect(countryCode) on click
 * - Hidden on mobile (< lg)
 */

import { useState, useEffect, useMemo } from 'react';
import { Search } from 'lucide-react';
import { container } from '@/core/di/container';
import { COUNTRIES } from '@/core/constants/countries';
import { CountryFlag } from '@/presentation/components/common/CountryFlag/CountryFlag';

// Tailwind only generates class names it finds whole in the source, so
// each accent spells its classes out.
const ACCENTS = {
    gold: {
        heading: 'text-[#FFD700]',
        inputFocus: 'focus:border-[#FFD700]/40',
        active: 'border-[#FFD700] bg-[#FFD700]/10 text-[#FFD700]',
        hoverText: 'hover:text-[#FFD700]',
    },
    blue: {
        heading: 'text-[#3b82f6]',
        inputFocus: 'focus:border-[#3b82f6]/40',
        active: 'border-[#3b82f6] bg-[#3b82f6]/10 text-[#3b82f6]',
        hoverText: 'hover:text-[#3b82f6]',
    },
};

export function ProductCategorySidebar({ activeCategoryId, activeCountry, onCategorySelect, onCountrySelect, allLabel = 'All Products', accent = 'gold' }) {
    const a = ACCENTS[accent] || ACCENTS.gold;
    const [parents, setParents] = useState([]);
    const [subMap, setSubMap] = useState({});
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedParents, setExpandedParents] = useState({});
    const [countrySearch, setCountrySearch] = useState('');

    // Fetch categories on mount
    useEffect(() => {
        let cancelled = false;

        const fetchCategories = async () => {
            try {
                const repo = container.getCategoryRepository();
                const parentCategories = await repo.getParentCategories();

                if (cancelled) return;

                const subResults = await Promise.all(
                    parentCategories.map((parent) =>
                        repo.getSubCategories(parent.id).then((subs) => ({ parentId: parent.id, subs }))
                    )
                );

                if (cancelled) return;

                const newSubMap = {};
                subResults.forEach(({ parentId, subs }) => {
                    newSubMap[parentId] = subs;
                });

                setParents(parentCategories);
                setSubMap(newSubMap);

                if (activeCategoryId) {
                    subResults.forEach(({ parentId, subs }) => {
                        if (subs.some((s) => s.id === activeCategoryId)) {
                            setExpandedParents((prev) => ({ ...prev, [parentId]: true }));
                        }
                    });
                }
            } catch (err) {
                console.error('ProductCategorySidebar: failed to fetch categories', err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchCategories();
        return () => { cancelled = true; };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Auto-expand parent when activeCategoryId changes
    useEffect(() => {
        if (!activeCategoryId) return;
        Object.entries(subMap).forEach(([parentId, subs]) => {
            if (subs.some((s) => s.id === activeCategoryId)) {
                setExpandedParents((prev) => ({ ...prev, [parentId]: true }));
            }
        });
    }, [activeCategoryId, subMap]);

    // Client-side category search
    const filtered = useMemo(() => {
        if (!searchTerm.trim()) return parents;
        const lower = searchTerm.toLowerCase();
        return parents.filter((parent) => {
            const parentMatch = parent.name.toLowerCase().includes(lower);
            const subMatch = (subMap[parent.id] || []).some((s) =>
                s.name.toLowerCase().includes(lower)
            );
            return parentMatch || subMatch;
        });
    }, [searchTerm, parents, subMap]);

    // Client-side country search — strip emoji flags for matching
    const filteredCountries = useMemo(() => {
        if (!countrySearch.trim()) return COUNTRIES;
        const lower = countrySearch.toLowerCase();
        return COUNTRIES.filter((c) =>
            c.label.toLowerCase().includes(lower) || c.value.toLowerCase().includes(lower)
        );
    }, [countrySearch]);

    const toggleParent = (parentId) => {
        setExpandedParents((prev) => ({ ...prev, [parentId]: !prev[parentId] }));
    };

    const handleCategoryClick = (categoryId) => {
        onCategorySelect?.(categoryId);
    };

    const handleAllProducts = () => {
        onCategorySelect?.(null);
    };

    const handleCountryClick = (countryCode) => {
        // Toggle: click same country to deselect
        onCountrySelect?.(activeCountry === countryCode ? '' : countryCode);
    };

    return (
        // sticky aside'ın kendisinde olmalı: içteki kutu sticky olunca kendi
        // yüksekliğindeki aside'ın içinde kayacak yer bulamıyordu
        <aside className="hidden lg:flex flex-col w-56 flex-shrink-0 self-start sticky top-[calc(var(--navbar-height)+1rem)]">
            <div className="bg-[#1a2332] rounded-2xl border border-[rgba(255,255,255,0.07)] overflow-hidden flex flex-col max-h-[calc(100vh-var(--navbar-height)-2rem)]">

                {/* ── Categories Section ── */}
                <div className="px-4 pt-4 pb-3 border-b border-[rgba(255,255,255,0.06)]">
                    <h3 className={`text-xs uppercase tracking-wider font-semibold ${a.heading} mb-3`}>
                        Categories
                    </h3>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748b]" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search categories..."
                            className={`w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-white placeholder-[#64748b] focus:outline-none ${a.inputFocus} transition-colors`}
                        />
                    </div>
                </div>

                {/* Category list */}
                <nav className="overflow-y-auto py-2 scrollbar-thin" style={{ maxHeight: '35vh' }}>
                    <button
                        onClick={handleAllProducts}
                        className={`w-full text-left px-4 py-2.5 text-sm font-semibold transition-all flex items-center gap-2 border-l-2 ${
                            !activeCategoryId
                                ? a.active
                                : 'border-transparent text-gray-300 hover:text-white hover:bg-[rgba(255,255,255,0.05)]'
                        }`}
                    >
                        {allLabel}
                    </button>

                    {loading ? (
                        <div className="px-4 py-6 flex flex-col gap-2">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <div
                                    key={i}
                                    className="h-3 rounded-full bg-[rgba(255,255,255,0.06)] animate-pulse"
                                    style={{ width: `${55 + i * 7}%` }}
                                />
                            ))}
                        </div>
                    ) : filtered.length === 0 ? (
                        <p className="px-4 py-4 text-xs text-[#64748b]">No categories found.</p>
                    ) : (
                        filtered.map((parent) => {
                            const subs = subMap[parent.id] || [];
                            const isExpanded = expandedParents[parent.id];
                            const isParentActive = parent.id === activeCategoryId;

                            const visibleSubs = searchTerm.trim()
                                ? subs.filter((s) =>
                                      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                      parent.name.toLowerCase().includes(searchTerm.toLowerCase())
                                  )
                                : subs;

                            return (
                                <div key={parent.id}>
                                    <button
                                        onClick={() => {
                                            if (subs.length > 0) {
                                                toggleParent(parent.id);
                                            }
                                            handleCategoryClick(parent.id);
                                        }}
                                        className={`w-full text-left px-4 py-2.5 text-sm font-bold transition-all flex items-center justify-between border-l-2 ${
                                            isParentActive
                                                ? a.active
                                                : `border-transparent text-white hover:bg-[rgba(255,255,255,0.05)] ${a.hoverText}`
                                        }`}
                                    >
                                        <span className="truncate">{parent.name}</span>
                                        {subs.length > 0 && (
                                            <svg
                                                className={`w-3 h-3 flex-shrink-0 transition-transform text-[#64748b] ${isExpanded || searchTerm ? 'rotate-180' : ''}`}
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        )}
                                    </button>

                                    {(isExpanded || searchTerm) && visibleSubs.length > 0 && (
                                        <div className="pl-2">
                                            {visibleSubs.map((sub) => {
                                                const isSubActive = sub.id === activeCategoryId;
                                                return (
                                                    <button
                                                        key={sub.id}
                                                        onClick={() => handleCategoryClick(sub.id)}
                                                        className={`w-full text-left px-4 py-2 text-xs transition-all border-l-2 ${
                                                            isSubActive
                                                                ? `${a.active} font-semibold`
                                                                : 'border-transparent text-gray-400 hover:text-white hover:bg-[rgba(255,255,255,0.04)]'
                                                        }`}
                                                    >
                                                        {sub.name}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </nav>

                {/* ── Country Section ── */}
                <div className="px-4 pt-3 pb-3 border-t border-[rgba(255,255,255,0.06)]">
                    <h3 className={`text-xs uppercase tracking-wider font-semibold ${a.heading} mb-3`}>
                        Country
                    </h3>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748b]" />
                        <input
                            type="text"
                            value={countrySearch}
                            onChange={(e) => setCountrySearch(e.target.value)}
                            placeholder="Search countries..."
                            className={`w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-white placeholder-[#64748b] focus:outline-none ${a.inputFocus} transition-colors`}
                        />
                    </div>
                </div>

                <nav className="overflow-y-auto py-2 scrollbar-thin" style={{ maxHeight: '30vh' }}>
                    {/* All Countries */}
                    <button
                        onClick={() => onCountrySelect?.('')}
                        className={`w-full text-left px-4 py-2 text-sm transition-all flex items-center gap-2 border-l-2 ${
                            !activeCountry
                                ? `${a.active} font-semibold`
                                : 'border-transparent text-gray-300 hover:text-white hover:bg-[rgba(255,255,255,0.05)]'
                        }`}
                    >
                        All Countries
                    </button>

                    {filteredCountries.length === 0 ? (
                        <p className="px-4 py-4 text-xs text-[#64748b]">No countries found.</p>
                    ) : (
                        filteredCountries.map((c) => {
                            const isActive = activeCountry === c.value;
                            return (
                                <button
                                    key={c.value}
                                    onClick={() => handleCountryClick(c.value)}
                                    className={`w-full text-left px-4 py-2 text-xs transition-all flex items-center gap-2 border-l-2 ${
                                        isActive
                                            ? `${a.active} font-semibold`
                                            : 'border-transparent text-gray-400 hover:text-white hover:bg-[rgba(255,255,255,0.04)]'
                                    }`}
                                >
                                    <CountryFlag countryCode={c.value} size={14} />
                                    <span className="truncate">{c.label.replace(/^[\u{1F1E0}-\u{1F1FF}]{2}\s*/u, '').trim()}</span>
                                </button>
                            );
                        })
                    )}
                </nav>
            </div>
        </aside>
    );
}
