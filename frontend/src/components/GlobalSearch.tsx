/**
 * GlobalSearch Component
 *
 * Features:
 * - Header search bar with debounce (300ms)
 * - Input validation (min 2 characters)
 * - Autocomplete suggestions from recent searches
 * - Keyboard navigation (arrow keys, enter, escape)
 * - Loading spinner while fetching
 * - Responsive design
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSearch } from '../contexts/SearchContext';

interface GlobalSearchProps {
  placeholder?: string;
  className?: string;
  onFocus?: () => void;
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({
  placeholder = 'Search files and folders...',
  className = '',
  onFocus,
}) => {
  const {
    query,
    setQuery,
    isFetching,
    recentSearches,
    executeSearch,
    openSearch,
    addToRecentSearches,
  } = useSearch();

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Filter suggestions based on current query
  const suggestions = query.length > 0
    ? recentSearches.filter((s) =>
        s.toLowerCase().includes(query.toLowerCase()) && s.toLowerCase() !== query.toLowerCase()
      ).slice(0, 5)
    : recentSearches.slice(0, 5);

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          // Select suggestion
          const selected = suggestions[selectedIndex];
          setQuery(selected);
          setShowSuggestions(false);
          setSelectedIndex(-1);
          openSearch();
          addToRecentSearches(selected);
        } else if (query.length >= 2) {
          // Execute search
          executeSearch();
          setShowSuggestions(false);
          openSearch();
        }
      } else if (e.key === 'Escape') {
        setShowSuggestions(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
      }
    },
    [suggestions, selectedIndex, query, setQuery, executeSearch, openSearch, addToRecentSearches]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setSelectedIndex(-1);
    if (value.length > 0) {
      setShowSuggestions(true);
    }
  };

  const handleInputFocus = () => {
    if (recentSearches.length > 0 || query.length > 0) {
      setShowSuggestions(true);
    }
    onFocus?.();
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    openSearch();
    addToRecentSearches(suggestion);
    inputRef.current?.focus();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.length >= 2) {
      executeSearch();
      setShowSuggestions(false);
      openSearch();
    }
  };

  const handleClear = () => {
    setQuery('');
    setShowSuggestions(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={handleSearchSubmit}>
        <div className="relative">
          {/* Search Icon */}
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg
              className="h-5 w-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-shadow"
            autoComplete="off"
            aria-label="Search"
            aria-expanded={showSuggestions}
            aria-haspopup="listbox"
            aria-controls="search-suggestions"
          />

          {/* Loading Spinner / Clear Button */}
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            {isFetching ? (
              <svg
                className="animate-spin h-5 w-5 text-blue-500"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : query.length > 0 ? (
              <button
                type="button"
                onClick={handleClear}
                className="text-gray-400 hover:text-gray-600 focus:outline-none"
                aria-label="Clear search"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            ) : null}
          </div>
        </div>
      </form>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          id="search-suggestions"
          className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden"
          role="listbox"
        >
          <div className="py-1">
            <div className="px-3 py-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider">
              Recent Searches
            </div>
            {suggestions.map((suggestion, index) => (
              <button
                key={suggestion}
                onClick={() => handleSuggestionClick(suggestion)}
                onMouseEnter={() => setSelectedIndex(index)}
                className={`w-full px-3 py-2 text-left text-sm flex items-center ${
                  index === selectedIndex
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
                role="option"
                aria-selected={index === selectedIndex}
              >
                <svg
                  className="w-4 h-4 mr-2 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="flex-1 truncate">{suggestion}</span>
                {query.length > 0 && suggestion.toLowerCase().includes(query.toLowerCase()) && (
                  <span className="text-xs text-gray-400 ml-2">match</span>
                )}
              </button>
            ))}
          </div>

          {/* Validation hint */}
          {query.length > 0 && query.length < 2 && (
            <div className="px-3 py-2 text-xs text-gray-500 border-t border-gray-100">
              Type at least 2 characters to search
            </div>
          )}

          {/* Search hint */}
          {query.length >= 2 && (
            <div className="px-3 py-2 text-xs text-gray-500 border-t border-gray-100 flex items-center justify-between">
              <span>Press Enter to search for &quot;{query}&quot;</span>
              <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">↵</kbd>
            </div>
          )}
        </div>
      )}

      {/* Empty state when focused with no recent searches */}
      {showSuggestions && suggestions.length === 0 && query.length === 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg p-4 text-center"
        >
          <svg
            className="w-8 h-8 mx-auto text-gray-300 mb-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <p className="text-sm text-gray-500">Start typing to search</p>
          <p className="text-xs text-gray-400 mt-1">Search files, folders, and documents</p>
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
