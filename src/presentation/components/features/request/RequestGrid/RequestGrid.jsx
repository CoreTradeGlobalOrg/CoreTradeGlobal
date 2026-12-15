/**
 * RequestGrid Component
 *
 * Displays a grid of requests using the .rfq-card style (Dark Theme)
 * Matches FeaturedRFQs EXACTLY
 * Supports filtering props
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { container } from '@/core/di/container';
import { COUNTRIES } from '@/core/constants/countries';
import { CountryFlag } from '@/presentation/components/common/CountryFlag/CountryFlag';
import { CategoryLink } from '@/presentation/components/common/CategoryLink/CategoryLink';
import { useCategories } from '@/presentation/hooks/category/useCategories';
import { useOwnerRoles } from '@/presentation/hooks/user/useOwnerRoles';

// Helper to get country name from ISO code
const getCountryName = (countryCode) => {
    if (!countryCode) return 'Global';
    const country = COUNTRIES.find(c => c.value === countryCode);
    if (country) {
        return country.label.replace(/^[\u{1F1E0}-\u{1F1FF}]{2}\s*/u, '').trim();
    }
    return countryCode;
};

// Helper to format relative time
const getRelativeTime = (date) => {
    if (!date) return '';

    const now = new Date();
    const past = date?.toDate ? date.toDate() : new Date(date);
    const diffMs = now - past;

    const minutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const months = Math.floor(days / 30);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (hours < 24) return `${hours} hr${hours > 1 ? 's' : ''} ago`;
    if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
    return `${months} month${months > 1 ? 's' : ''} ago`;
};

// DEFAULT_RFQS mock removed 2026-10-11 — same crawl-trap pattern as
// FeaturedProducts/ProductGrid. The /requests server shell now seeds
// via firebase-admin and passes `initialRequests` down.

// Firestore request doc → card fields. The docs store `productName` and
// `targetCountry`, not `title`/`country`, so the server-seeded
// initialRequests must go through this too (a ?search= URL filters them
// on the first render).
const toCardRequest = (r) => ({
    ...r,
    title: r.productName || r.title || '',
    country: r.targetCountry || r.country, // ISO code
    budget: r.budget ?? 'Negotiable',
});

export function RequestGrid({ searchQuery, categoryIdFilter, countryFilter, sidebarVisible = false, initialRequests = [] }) {
    const [requests, setRequests] = useState(() => initialRequests.map(toCardRequest));
    const [filteredRequests, setFilteredRequests] = useState(requests);
    const ownerRoles = useOwnerRoles(filteredRequests.map((r) => r.userId));
    const [loading, setLoading] = useState(initialRequests.length === 0);
    const { categories } = useCategories();

    // Fetch RFQs
    useEffect(() => {
        const fetchRequests = async () => {
            try {
                const firestoreDS = container.getFirestoreDataSource();
                const allRequests = await firestoreDS.query('requests', { limit: 50 });

                if (allRequests && allRequests.length > 0) {
                    const active = allRequests.filter(r => r.status === 'active');
                    const sorted = active.sort((a, b) => {
                        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
                        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
                        return dateB - dateA;
                    });

                    if (sorted.length > 0) {
                        setRequests(
                            sorted.map((r) => ({
                                ...toCardRequest(r),
                                timeAgo: getRelativeTime(r.updatedAt || r.createdAt),
                            }))
                        );
                    }
                }
            } catch (error) {
                console.error('Error fetching requests:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchRequests();
    }, []);

    // Filter Logic and resolve category names
    useEffect(() => {
        let result = requests.map(r => {
            // Resolve category name from categoryId
            const category = categories?.find(c => c.value === r.categoryId);
            return {
                ...r,
                categoryName: category?.name || r.category || ''
            };
        });

        if (searchQuery) {
            const lowerQ = searchQuery.toLowerCase();
            const matches = (value) => typeof value === 'string' && value.toLowerCase().includes(lowerQ);
            result = result.filter(r =>
                matches(r.title) || matches(r.description) || matches(r.categoryName) || matches(r.country)
            );
        }

        if (categoryIdFilter) {
            result = result.filter(r => r.categoryId === categoryIdFilter);
        }

        if (countryFilter) {
            result = result.filter(r => r.country === countryFilter);
        }

        setFilteredRequests(result);
    }, [requests, searchQuery, categoryIdFilter, countryFilter, categories]);

    // Same column counts as ProductGrid: the sidebar takes width from lg up.
    const gridColsClass = sidebarVisible
        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';


    if (loading) {
        return (
            <div className={`grid ${gridColsClass} gap-6`}>
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-[300px] bg-[rgba(255,255,255,0.05)] rounded-[20px] animate-pulse" />
                ))}
            </div>
        );
    }

    if (filteredRequests.length === 0) {
        return (
            <div className="text-center py-20">
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-bold text-white mb-2">No active requests found</h3>
                <p className="text-[#A0A0A0]">Try adjusting your search or filters.</p>
            </div>
        );
    }

    return (
        <div className={`grid ${gridColsClass} gap-6`}>
            {filteredRequests.map((rfq) => {
                const logistics = ownerRoles.get(rfq.userId) === 'logistics_provider';
                return (
                <Link key={rfq.id} href={`/request/${rfq.id}`} className="block">
                    <div
                        className={
                            'rfq-card cursor-pointer hover:shadow-[0_0_30px_rgba(59,130,246,0.15)] transition-all duration-300 !w-auto !min-w-0 !max-w-none'
                            + (logistics ? ' rfq-card--logistics' : ' hover:border-[#3b82f6]/50')
                        }
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-1.5 text-[13px] text-white">
                                <CountryFlag countryCode={rfq.country} size={16} />
                                <span>{getCountryName(rfq.country)}</span>
                            </div>
                            <span className="text-xs text-[var(--text-grey)]">{rfq.timeAgo || rfq.deadline}</span>
                        </div>

                        <h3 className="text-lg font-bold text-white mb-1 leading-snug">{rfq.title}</h3>
                        {rfq.categoryName && (
                            <CategoryLink
                                nested
                                href={`/requests?categoryId=${rfq.categoryId}`}
                                className="text-sm text-[#3b82f6] font-bold mb-3 block w-fit"
                            >
                                {rfq.categoryName}
                            </CategoryLink>
                        )}

                        <div className="bg-[rgba(255,255,255,0.03)] rounded-xl p-4 mb-4 flex flex-col gap-2">
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[var(--text-grey)]">Quantity:</span>
                                <span
                                    className="font-semibold"
                                    style={{
                                        background: 'linear-gradient(180deg, #ffffff 20%, #909090 100%)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                        backgroundClip: 'text'
                                    }}
                                >{rfq.quantity} {rfq.unit || 'PCE'}</span>
                            </div>
                            <div className="flex justify-between text-[13px]">
                                <span className="text-[var(--text-grey)]">Budget:</span>
                                <span
                                    className="font-semibold"
                                    style={{
                                        background: 'linear-gradient(180deg, #ffffff 20%, #909090 100%)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                        backgroundClip: 'text'
                                    }}
                                >{rfq.budget === 0 || rfq.budget === '0' ? 'Negotiable' : `$ ${rfq.budget}`}</span>
                            </div>
                        </div>

                        {rfq.description && (
                            <p className="text-[13px] text-[#94a3b8] leading-relaxed mb-5 line-clamp-2 overflow-hidden">{rfq.description}</p>
                        )}

                        <div className="mt-auto pt-4 border-t border-[rgba(255,255,255,0.05)] flex justify-end items-center">
                            <span className="bg-gradient-to-br from-[#3b82f6] to-[#2563eb] text-white border-0 px-5 py-2 rounded-full text-[13px] font-semibold shadow-lg hover:bg-blue-400 hover:-translate-y-0.5 transition-all">Quote Now</span>
                        </div>
                    </div>
                </Link>
                );
            })}
        </div>
    );
}
