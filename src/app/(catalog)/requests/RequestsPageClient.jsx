'use client';

import { RequestGrid } from '@/presentation/components/features/request/RequestGrid/RequestGrid';
import { ProductCategorySidebar } from '@/presentation/components/features/product/ProductCategorySidebar/ProductCategorySidebar';
import { SearchBar } from '@/presentation/components/common/SearchBar/SearchBar';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';

import { container } from '@/core/di/container';
import { COUNTRIES } from '@/core/constants/countries';
import { CountryFlag } from '@/presentation/components/common/CountryFlag/CountryFlag';
import { X } from 'lucide-react';

export function RequestsPageClient({ initialRequests = [], initialSearchParams = {} }) {
    // Same reasoning as /products: useSearchParams forces a Suspense
    // bailout that strips the SSR'd grid. Initial params come from the
    // server shell as a plain object; live URL mutations happen via
    // router.replace + window.location below. The category/country
    // filters mirror /products (ProductsPageClient).
    const router = useRouter();
    const pathname = usePathname();

    const initialCategoryId = initialSearchParams.categoryId || '';
    const initialSearch = initialSearchParams.search || '';
    const initialCountry = initialSearchParams.country || '';

    const [searchQuery, setSearchQuery] = useState(initialSearch);
    const [countryFilter, setCountryFilter] = useState(initialCountry);
    const [displayName, setDisplayName] = useState('Selected Category');

    const getCurrentParams = useCallback(() => {
        if (typeof window === 'undefined') return new URLSearchParams();
        return new URLSearchParams(window.location.search);
    }, []);

    const handleSearch = useCallback((value) => {
        setSearchQuery(value);
        const params = getCurrentParams();
        if (value) params.set('search', value);
        else params.delete('search');
        const newUrl = params.toString() ? `${pathname}?${params.toString()}` : pathname;
        router.replace(newUrl, { scroll: false });
    }, [pathname, router, getCurrentParams]);

    const handleCountryChange = useCallback((value) => {
        setCountryFilter(value);
        const params = getCurrentParams();
        if (value) params.set('country', value);
        else params.delete('country');
        const newUrl = params.toString() ? `${pathname}?${params.toString()}` : pathname;
        router.replace(newUrl, { scroll: false });
    }, [pathname, router, getCurrentParams]);

    const handleCategorySelect = useCallback((categoryId) => {
        const params = getCurrentParams();
        if (categoryId) params.set('categoryId', categoryId);
        else params.delete('categoryId');
        const newUrl = params.toString() ? `${pathname}?${params.toString()}` : pathname;
        router.replace(newUrl, { scroll: false });
    }, [pathname, router, getCurrentParams]);

    // Resolve the human-readable category label once the Firestore
    // lookup resolves (or when the user picks a new category).
    useEffect(() => {
        if (!initialCategoryId) {
            setDisplayName('Selected Category');
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const categoryRepo = container.getCategoryRepository();
                const category = await categoryRepo.getById(initialCategoryId);
                if (!cancelled && category?.name) setDisplayName(category.name);
            } catch (error) {
                console.error('Error fetching category name:', error);
            }
        })();
        return () => { cancelled = true; };
    }, [initialCategoryId]);

    return (
        <main className="min-h-screen pt-[calc(var(--navbar-height)+24px)] pb-20 px-6 bg-radial-navy">
            <div className="max-w-[1400px] mx-auto">
                <div className="mb-10 text-center max-w-2xl mx-auto">
                    <h1 className="text-4xl font-bold mb-3" style={{ background: 'linear-gradient(180deg, #ffffff 20%, #909090 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Live RFQ Feed</h1>
                    <p className="text-[#A0A0A0] mb-8">Browse active buying requests from vetted companies worldwide.</p>

                    <SearchBar
                        placeholder="Search RFQs by keyword, country..."
                        initialValue={searchQuery}
                        onSearch={handleSearch}
                        variant="blue"
                    />
                </div>

                {/* Sidebar + Grid layout */}
                <div className="flex gap-6 items-start">
                    <ProductCategorySidebar
                        activeCategoryId={initialCategoryId}
                        activeCountry={countryFilter}
                        onCategorySelect={handleCategorySelect}
                        onCountrySelect={handleCountryChange}
                        allLabel="All RFQs"
                        accent="blue"
                    />

                    <div className="flex-1 min-w-0">
                        {(initialCategoryId || countryFilter) && (
                            <div className="mb-6 flex items-center gap-2 flex-wrap">
                                {initialCategoryId && (
                                    <>
                                        <span className="text-[#A0A0A0]">Category:</span>
                                        <span className="bg-[#3b82f6] text-white px-3 py-1 rounded-full text-sm font-bold capitalize">
                                            {displayName}
                                        </span>
                                    </>
                                )}
                                {countryFilter && (
                                    <>
                                        <span className="text-[#A0A0A0]">{initialCategoryId ? '·' : ''} Country:</span>
                                        <span className="bg-[rgba(255,255,255,0.1)] text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5">
                                            <CountryFlag countryCode={countryFilter} size={14} />
                                            {COUNTRIES.find(c => c.value === countryFilter)?.label?.replace(/^[\u{1F1E0}-\u{1F1FF}]{2}\s*/u, '').trim() || countryFilter}
                                            <button onClick={() => handleCountryChange('')} className="ml-1 hover:text-red-400 transition-colors"><X className="w-3.5 h-3.5" /></button>
                                        </span>
                                    </>
                                )}
                            </div>
                        )}

                        <RequestGrid
                            searchQuery={searchQuery}
                            categoryIdFilter={initialCategoryId}
                            countryFilter={countryFilter}
                            sidebarVisible
                            initialRequests={initialRequests}
                        />
                    </div>
                </div>
            </div>
        </main>
    );
}
