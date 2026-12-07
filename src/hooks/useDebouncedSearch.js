import { useEffect, useState } from 'react';

export default function useDebouncedSearch() {
  const [search, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const trimmed = search.trim();

  useEffect(() => {
    if (trimmed === query) return;
    const timer = window.setTimeout(() => setQuery(trimmed), 350);
    return () => window.clearTimeout(timer);
  }, [trimmed, query]);

  function setSearch(value) {
    setDraft(value);
    if (!value.trim()) setQuery('');
  }

  return { search, setSearch, query, flushSearch: () => setQuery(trimmed) };
}
