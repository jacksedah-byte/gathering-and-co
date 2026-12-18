"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { rankSearchResults, seedSearchDocuments, type SiteSearchResult } from "../../../convex/search";
import { isConvexConfigured } from "../cms-runtime-provider";

const SUGGESTIONS = ["events", "partnerships", "event strategy", "speaking", "conference", "team"];

export default function SearchExperience() {
  const params = useSearchParams();
  const urlQuery = (params.get("q") ?? "").trim().slice(0, 100);
  const [input, setInput] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [lastUrlQuery, setLastUrlQuery] = useState(urlQuery);
  const convexResult = useQuery(api.content.search, isConvexConfigured && query.length >= 2 ? { query } : "skip");
  const fallback = useMemo(
    () => (!isConvexConfigured && query.length >= 2 ? rankSearchResults(query, seedSearchDocuments()) : []),
    [query],
  );

  // Keep the box and results in step when the address changes (back button, a shared link).
  if (urlQuery !== lastUrlQuery) {
    setLastUrlQuery(urlQuery);
    setInput(urlQuery);
    setQuery(urlQuery);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = input.trim().slice(0, 100);
      setQuery(next);
      const url = next ? `/search?q=${encodeURIComponent(next)}` : "/search";
      window.history.replaceState(null, "", url);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [input]);

  const results: SiteSearchResult[] = isConvexConfigured
    ? query.length >= 2
      ? convexResult?.results ?? []
      : []
    : fallback;
  const loading = isConvexConfigured && query.length >= 2 && convexResult === undefined;
  const searched = query.length >= 2;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = input.trim().slice(0, 100);
    setQuery(next);
    window.history.replaceState(null, "", next ? `/search?q=${encodeURIComponent(next)}` : "/search");
  };

  return <div className="site-search">
    <form className="site-search-form" role="search" onSubmit={submit}>
      <label className="site-search-field">
        <span className="sr-only">Search the website</span>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg>
        <input
          type="search"
          name="q"
          value={input}
          onChange={(event) => setInput(event.target.value.slice(0, 100))}
          placeholder="Search events, services, insights…"
          autoComplete="off"
          enterKeyHint="search"
        />
      </label>
      <button className="site-search-submit" type="submit">Search</button>
    </form>

    <div className="site-search-suggestions">
      <span>Try</span>
      {SUGGESTIONS.map((suggestion) => <Link key={suggestion} className="site-search-chip" href={`/search?q=${encodeURIComponent(suggestion)}`}>{suggestion}</Link>)}
    </div>

    <p className="site-search-status" role="status" aria-live="polite">
      {!searched
        ? "Type at least two letters to search the website."
        : loading
          ? "Searching…"
          : `${results.length} ${results.length === 1 ? "result" : "results"} for “${query}”`}
    </p>

    {searched && !loading && results.length > 0 && <ol className="site-search-results" aria-label="Search results">
      {results.map((result) => <li key={result.id}>
        <Link className="site-search-result" href={result.href}>
          <span className="site-search-type">{result.type}</span>
          <span className="site-search-copy">
            <span className="site-search-title">{result.title}</span>
            {result.description && <span className="site-search-description">{result.description}</span>}
          </span>
          <span className="site-search-open">Open <span aria-hidden="true">↗</span></span>
        </Link>
      </li>)}
    </ol>}

    {searched && !loading && results.length === 0 && <div className="cms-empty">
      <p>No results for “{query}”. Try fewer or different words, or <Link href="/contact">ask us directly</Link>.</p>
    </div>}
  </div>;
}
