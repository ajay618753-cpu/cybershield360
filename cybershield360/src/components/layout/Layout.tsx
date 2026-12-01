import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Menu,
  Moon,
  Presentation,
  Search,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { NAV_GROUPS, NAV_ITEMS } from '../../config/navigation';
import { useApp } from '../../context/AppContext';
import { QUICK_SEARCH_SUGGESTIONS, searchPlatform } from '../../services/globalSearch';
import { DemoTourModal } from '../DemoTourModal';

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (terms.length === 0) return text;
  const regex = new RegExp(`(${terms.join('|')})`, 'ig');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={`${part}-${idx}`}
        className="rounded bg-blue-500/20 px-0.5 text-blue-700 dark:bg-cyan-500/25 dark:text-cyan-300"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    profile,
    preferences,
    updatePreferences,
    notifications,
    markAllNotificationsRead,
    clearNotifications,
    reports,
    activities,
    toasts,
    dismissToast,
    setDemoTourOpen,
    training,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(
    () => searchPlatform(searchQuery, reports, activities),
    [activities, reports, searchQuery]
  );

  useEffect(() => {
    setHighlightedIdx(0);
  }, [searchQuery]);

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSearchResult = (path: string) => {
    navigate(path);
    setSearchQuery('');
    setSearchOpen(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      return;
    }
    if (!searchResults.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSearchOpen(true);
      setHighlightedIdx((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSearchOpen(true);
      setHighlightedIdx((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = searchResults[highlightedIdx] || searchResults[0];
      if (target) {
        handleSelectSearchResult(target.path);
      }
    }
  };

  const activeNav = NAV_ITEMS.find((item) => item.path === location.pathname);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-cs-navy dark:text-slate-100">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-cs-border dark:bg-cs-surface lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-cs-border">
          <button
            type="button"
            onClick={() => {
              navigate('/');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                  CyberShield 360
                </span>
              </div>
              <p className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
                Intelligence Platform
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-cs-elevated lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group}>
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {group}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        end={item.path === '/'}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                            isActive
                              ? 'bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-cs-elevated dark:hover:text-slate-200'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3 dark:border-cs-border">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-cs-border dark:bg-cs-panel">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Training XP</span>
              <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                {training.xp} XP
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Local-first workspace • v1.0.0
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-cs-border dark:bg-cs-surface/90 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-cs-elevated lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumb */}
            <div className="hidden items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 xl:flex">
              <span>CyberShield 360</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {activeNav?.label || 'Workspace'}
              </span>
            </div>

            {/* Global Search */}
            <div ref={searchContainerRef} className="relative w-full max-w-lg">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search tools, threats, courses, reports..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-16 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-cs-border dark:bg-cs-panel dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-cs-navy"
                aria-label="Global platform search"
                role="combobox"
                aria-expanded={Boolean(searchOpen)}
                aria-autocomplete="list"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                    setSearchOpen(true);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 dark:border-cs-border dark:bg-cs-surface sm:inline-block">
                  Ctrl K
                </kbd>
              )}

              {searchOpen && !searchQuery.trim() && (
                <div className="cs-card absolute left-0 right-0 top-full z-50 mt-1.5 p-3 shadow-2xl">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Popular Security Searches
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SEARCH_SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => {
                          setSearchQuery(suggestion);
                          setSearchOpen(true);
                          searchInputRef.current?.focus();
                        }}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-500/40 hover:text-blue-600 dark:border-cs-border dark:bg-cs-surface dark:text-slate-300 dark:hover:text-cyan-400"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchOpen && searchQuery.trim() && (
                <div
                  role="listbox"
                  className="cs-card absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden shadow-2xl"
                >
                  <div className="max-h-80 overflow-y-auto p-1.5">
                    {searchResults.length === 0 ? (
                      <div className="px-3 py-4 text-center">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          No matching or related results found for "{searchQuery.trim()}".
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Try keywords like Phishing, EXIF, 2FA, SHA-256, SPF, or Ransomware.
                        </p>
                      </div>
                    ) : (
                      searchResults.map((res, idx) => (
                        <button
                          key={res.id}
                          type="button"
                          role="option"
                          aria-selected={idx === highlightedIdx}
                          onClick={() => handleSelectSearchResult(res.path)}
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                            idx === highlightedIdx
                              ? 'bg-blue-600/10 dark:bg-blue-500/20'
                              : 'hover:bg-slate-100 dark:hover:bg-cs-elevated'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate font-medium text-slate-900 dark:text-white">
                                {renderHighlightedText(res.label, searchQuery)}
                              </p>
                              {(res.matchType === 'Related' || res.matchType === 'Similar') && (
                                <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan-700 dark:text-cyan-300">
                                  {res.matchedVia || res.matchType}
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {res.sublabel}
                            </p>
                          </div>
                          <span className="shrink-0 rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-600 dark:text-blue-400">
                            {res.kind}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500 dark:border-cs-border dark:bg-cs-surface dark:text-slate-400">
                    <span>{searchResults.length} result(s)</span>
                    <span>↑↓ Navigate · ↵ Open · Esc Close</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoTourOpen(true)}
              className={`hidden items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition sm:inline-flex ${
                preferences.presentationMode
                  ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-cs-border dark:bg-cs-panel dark:text-slate-300 dark:hover:bg-cs-elevated'
              }`}
              title="Open Competition Presentation & Guided Tour"
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>Demo Guide</span>
            </button>

            <button
              type="button"
              onClick={() =>
                updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })
              }
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-cs-border dark:text-slate-300 dark:hover:bg-cs-elevated"
              aria-label="Toggle color theme"
              title="Toggle Dark / Light Theme"
            >
              {preferences.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-cs-border dark:text-slate-300 dark:hover:bg-cs-elevated"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="cs-card absolute right-0 top-full z-40 mt-2 w-80 p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-cs-border">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Notifications
                    </span>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Mark read
                      </button>
                      <button
                        type="button"
                        onClick={clearNotifications}
                        className="text-slate-500 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No notifications yet. High-risk or suspicious findings appear here.
                    </p>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`w-full rounded-lg border p-2.5 text-left transition ${
                            n.read
                              ? 'border-slate-200 bg-transparent dark:border-cs-border'
                              : 'border-blue-500/30 bg-blue-500/5'
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {n.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm transition hover:bg-slate-100 dark:border-cs-border dark:hover:bg-cs-elevated"
                aria-label="User profile menu"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                  {profile.displayName.charAt(0).toUpperCase()}
                </div>
                <span className="hidden max-w-[110px] truncate text-xs font-medium text-slate-700 dark:text-slate-200 md:inline">
                  {profile.displayName}
                </span>
              </button>

              {profileOpen && (
                <div className="cs-card absolute right-0 top-full z-40 mt-2 w-60 p-2 shadow-xl">
                  <div className="border-b border-slate-200 px-3 py-2 dark:border-cs-border">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.displayName}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {profile.role}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-cs-elevated"
                    >
                      <User className="h-3.5 w-3.5" />
                      Profile & Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setDemoTourOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-cs-elevated"
                    >
                      <Presentation className="h-3.5 w-3.5" />
                      Competition Demo Guide
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Presentation Mode Persistent Strip if active */}
        {preferences.presentationMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 bg-cyan-500/10 px-4 py-2 text-xs text-cyan-900 dark:text-cyan-200 sm:px-6">
            <span>
              <strong>Competition Presentation Mode Active:</strong> Any preloaded records are
              explicitly badged as <em>SAMPLE DEMO DATA</em> and separated from your real scans.
            </span>
            <button
              type="button"
              onClick={() => setDemoTourOpen(true)}
              className="font-semibold underline hover:no-underline"
            >
              Manage Demo / Tour
            </button>
          </div>
        )}

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>

        <footer className="border-t border-slate-200 px-6 py-4 text-xs text-slate-500 dark:border-cs-border dark:text-slate-400">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <span>
              CyberShield 360 • Unified Cybersecurity Intelligence & Awareness Platform
            </span>
            <span>
              Local-first privacy • Heuristic & educational analysis • Never guarantees complete
              protection
            </span>
          </div>
        </footer>
      </div>

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="cs-card flex items-start justify-between gap-2 border-l-4 border-l-blue-500 p-3.5 shadow-lg"
          >
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <DemoTourModal />
    </div>
  );
}
