/**
 * Search Context Provider.
 *
 * Manages global search state including:
 * - Search query and filters
 * - Search results caching
 * - Recent searches history
 * - Search visibility state
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { search } from '../services/searchService';
import type {
  SearchRequest,
  SearchResponse,
  SearchFilters,
  SearchResultItem,
} from '../types/search';

const RECENT_SEARCHES_KEY = 'dms_recent_searches';
const MAX_RECENT_SEARCHES = 10;

interface SearchContextType {
  // Search state
  query: string;
  debouncedQuery: string;
  filters: SearchFilters;
  folderId: string | null;
  page: number;
  perPage: number;

  // Results
  searchResponse: SearchResponse | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  isFetching: boolean;

  // Recent searches
  recentSearches: string[];

  // UI State
  isSearchOpen: boolean;
  showFilters: boolean;

  // Actions
  setQuery: (query: string) => void;
  setFilters: (filters: SearchFilters) => void;
  setFilter: <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => void;
  setFolderId: (folderId: string | null) => void;
  setPage: (page: number) => void;
  clearFilters: () => void;
  clearSearch: () => void;
  executeSearch: () => void;
  toggleSearch: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  toggleFilters: () => void;
  addToRecentSearches: (query: string) => void;
  clearRecentSearches: () => void;
  handleResultSelect: (result: SearchResultItem) => void;
  onResultSelect?: (result: SearchResultItem) => void;
  setOnResultSelect: (callback: ((result: SearchResultItem) => void) | undefined) => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

interface SearchProviderProps {
  children: React.ReactNode;
}

export const SearchProvider: React.FC<SearchProviderProps> = ({ children }) => {
  // Search state
  const [query, setQueryState] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filters, setFiltersState] = useState<SearchFilters>({});
  const [folderId, setFolderIdState] = useState<string | null>(null);
  const [page, setPageState] = useState(1);
  const perPage = 20;

  // UI state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Recent searches
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Result selection callback
  const [onResultSelect, setOnResultSelectState] = useState<
    ((result: SearchResultItem) => void) | undefined
  >(undefined);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      if (query !== debouncedQuery) {
        setPageState(1);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, debouncedQuery]);

  // Save recent searches to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
    } catch {
      // Ignore localStorage errors
    }
  }, [recentSearches]);

  // Build search request
  const searchRequest: SearchRequest | null = useMemo(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) return null;

    return {
      q: debouncedQuery,
      folderId: folderId || undefined,
      type: filters.type || undefined,
      dateFrom: filters.dateFrom || undefined,
      dateTo: filters.dateTo || undefined,
      page,
      perPage,
    };
  }, [debouncedQuery, folderId, filters, page, perPage]);

  // Search query with React Query
  const {
    data: searchResponse,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery({
    queryKey: ['search', searchRequest],
    queryFn: () => search(searchRequest!),
    enabled: !!searchRequest,
    staleTime: 1000 * 60, // 1 minute
    placeholderData: (previousData) => previousData,
  });

  // Actions
  const setQuery = useCallback((newQuery: string) => {
    setQueryState(newQuery);
  }, []);

  const setFilters = useCallback((newFilters: SearchFilters) => {
    setFiltersState(newFilters);
    setPageState(1);
  }, []);

  const setFilter = useCallback(
    <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
      setFiltersState((prev) => ({ ...prev, [key]: value }));
      setPageState(1);
    },
    []
  );

  const setFolderId = useCallback((newFolderId: string | null) => {
    setFolderIdState(newFolderId);
    setPageState(1);
  }, []);

  const setPage = useCallback((newPage: number) => {
    setPageState(newPage);
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState({});
    setPageState(1);
  }, []);

  const clearSearch = useCallback(() => {
    setQueryState('');
    setDebouncedQuery('');
    setFiltersState({});
    setFolderIdState(null);
    setPageState(1);
  }, []);

  const executeSearch = useCallback(() => {
    if (query.length >= 2) {
      setDebouncedQuery(query);
      addToRecentSearches(query);
    }
  }, [query]);

  const toggleSearch = useCallback(() => {
    setIsSearchOpen((prev) => !prev);
  }, []);

  const openSearch = useCallback(() => {
    setIsSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    clearSearch();
  }, [clearSearch]);

  const toggleFilters = useCallback(() => {
    setShowFilters((prev) => !prev);
  }, []);

  const addToRecentSearches = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setRecentSearches((prev) => {
      const filtered = prev.filter(
        (s) => s.toLowerCase() !== searchQuery.toLowerCase()
      );
      return [searchQuery, ...filtered].slice(0, MAX_RECENT_SEARCHES);
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const handleResultSelect = useCallback(
    (result: SearchResultItem) => {
      if (onResultSelect) {
        onResultSelect(result);
      }
      // Add to recent searches when clicking a result
      if (query) {
        addToRecentSearches(query);
      }
    },
    [onResultSelect, query, addToRecentSearches]
  );

  const setOnResultSelect = useCallback(
    (callback: ((result: SearchResultItem) => void) | undefined) => {
      setOnResultSelectState(() => callback);
    },
    []
  );

  const contextValue = useMemo(
    () => ({
      // State
      query,
      debouncedQuery,
      filters,
      folderId,
      page,
      perPage,

      // Results
      searchResponse: searchResponse ?? null,
      isLoading,
      isError,
      error: error as Error | null,
      isFetching,

      // Recent searches
      recentSearches,

      // UI State
      isSearchOpen,
      showFilters,

      // Actions
      setQuery,
      setFilters,
      setFilter,
      setFolderId,
      setPage,
      clearFilters,
      clearSearch,
      executeSearch,
      toggleSearch,
      openSearch,
      closeSearch,
      toggleFilters,
      addToRecentSearches,
      clearRecentSearches,
      handleResultSelect,
      onResultSelect,
      setOnResultSelect,
    }),
    [
      query,
      debouncedQuery,
      filters,
      folderId,
      page,
      perPage,
      searchResponse,
      isLoading,
      isError,
      error,
      isFetching,
      recentSearches,
      isSearchOpen,
      showFilters,
      setQuery,
      setFilters,
      setFilter,
      setFolderId,
      setPage,
      clearFilters,
      clearSearch,
      executeSearch,
      toggleSearch,
      openSearch,
      closeSearch,
      toggleFilters,
      addToRecentSearches,
      clearRecentSearches,
      handleResultSelect,
      onResultSelect,
      setOnResultSelect,
    ]
  );

  return (
    <SearchContext.Provider value={contextValue}>
      {children}
    </SearchContext.Provider>
  );
};

export const useSearch = (): SearchContextType => {
  const context = useContext(SearchContext);
  if (context === undefined) {
    throw new Error('useSearch must be used within a SearchProvider');
  }
  return context;
};

export default SearchContext;
