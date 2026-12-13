'use client';

import React, { useEffect, useState } from 'react';
import { Check, Loader2, Search, UserPlus, X } from 'lucide-react';
import { ShareRecipient } from '@/types';
import { searchUsersForSharing } from '@/lib/db/privacy';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn } from '@/lib/utils';

export interface RecipientPickerProps {
  currentUserId?: string;
  selected: ShareRecipient[];
  onChange: (next: ShareRecipient[]) => void;
  label?: string;
  helperText?: string;
  emptyText?: string;
}

export function formatRecipientLabel(user: Pick<ShareRecipient, 'display_name' | 'username' | 'show_display_name'>): string {
  if (user.show_display_name && user.display_name) {
    return `${user.display_name} (@${user.username})`;
  }
  return `@${user.username}`;
}

/**
 * Searchable recipient selector shared by Preferable post sharing and Preferable avatar sharing.
 * Strictly respects each candidate user's `show_display_name` and `can_view_avatar` rules.
 */
export function RecipientPicker({
  currentUserId,
  selected,
  onChange,
  label = 'Allowed Recipients',
  helperText = 'Search registered adventurers by username or visible display name.',
  emptyText = 'No matching users found.',
}: RecipientPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ShareRecipient[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const list = await searchUsersForSharing(query, currentUserId);
        if (!cancelled) {
          setResults(list);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, currentUserId]);

  const toggleRecipient = (user: ShareRecipient) => {
    const exists = selected.some(s => s.id === user.id);
    if (exists) {
      onChange(selected.filter(s => s.id !== user.id));
    } else {
      onChange([...selected, user]);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-bg/60 p-3.5">
      <div>
        <span className="flex items-center gap-1.5 text-sm font-medium text-text">
          <UserPlus className="h-4 w-4 text-primary" />
          {label}
        </span>
        {helperText && <p className="mt-0.5 text-xs text-text-muted">{helperText}</p>}
      </div>

      {/* Selected Chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map(item => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 py-1 pl-1.5 pr-2 text-xs font-medium text-text"
            >
              <UserAvatar
                src={item.avatar_url}
                name={item.display_name}
                username={item.username}
                size="xs"
                className="h-5 w-5 text-[9px]"
              />
              <span>{formatRecipientLabel(item)}</span>
              <button
                type="button"
                onClick={() => onChange(selected.filter(s => s.id !== item.id))}
                aria-label={`Remove ${item.username}`}
                className="rounded-full p-0.5 text-text-muted hover:bg-primary/20 hover:text-text"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search @username..."
          aria-label="Search users"
          className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-9 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {searching && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-text-muted" />
        )}
      </div>

      {/* Matching Users List */}
      <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
        {!searching && results.length === 0 ? (
          <p className="py-3 text-center text-xs text-text-muted">{emptyText}</p>
        ) : (
          results.map(candidate => {
            const isSelected = selected.some(s => s.id === candidate.id);
            return (
              <button
                key={candidate.id}
                type="button"
                onClick={() => toggleRecipient(candidate)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors',
                  isSelected
                    ? 'border-primary/40 bg-primary/10 text-text'
                    : 'border-transparent bg-surface/70 text-text hover:border-border hover:bg-surface',
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar
                    src={candidate.avatar_url}
                    name={candidate.display_name}
                    username={candidate.username}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-text">
                      {formatRecipientLabel(candidate)}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs',
                    isSelected
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-bg text-transparent',
                  )}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
