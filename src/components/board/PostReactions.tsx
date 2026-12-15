'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PostReactionSummary, ReactionType } from '@/types';
import { REACTION_LIST, REACTION_META, ReactionIcon } from '@/components/ui/ReactionIcons';
import { cn } from '@/lib/utils';

export interface CompactPostReactionControlProps {
  summary: PostReactionSummary;
  onReact: (reactionType: ReactionType) => void;
  onTrayOpenChange?: (open: boolean) => void;
}

/**
 * Pattern B (Compact Card Footer): Single reaction trigger button + floating 3-icon tray.
 * - Mouse/fine pointer: hovering opens the floating tray (~150ms close delay + hover bridge);
 *   direct click toggles `'love'` (or removes the currently active reaction).
 * - Touch/coarse pointer: tapping opens/closes the floating tray so users can pick any reaction.
 */
export function CompactPostReactionControl({
  summary,
  onReact,
  onTrayOpenChange,
}: CompactPostReactionControlProps) {
  const { counts, total, userReaction } = summary;
  const [trayOpen, setTrayOpen] = useState(false);
  const [animNonce, setAnimNonce] = useState(0);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  const setOpenSafe = (next: boolean) => {
    setTrayOpen(next);
    onTrayOpenChange?.(next);
  };

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openTray = () => {
    clearCloseTimer();
    setOpenSafe(true);
  };

  const scheduleCloseTray = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenSafe(false);
      closeTimerRef.current = null;
    }, 150);
  };

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  useEffect(() => {
    if (!trayOpen) return;
    const handleOutsidePointerDown = (ev: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(ev.target as Node)) {
        setOpenSafe(false);
      }
    };
    const handleEscape = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpenSafe(false);
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  });

  const activeMeta = userReaction ? REACTION_META[userReaction] : null;

  const triggerReaction = (type: ReactionType) => {
    setAnimNonce(n => n + 1);
    onReact(type);
  };

  const handleTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const isCoarsePointer =
      lastPointerTypeRef.current === 'touch' ||
      lastPointerTypeRef.current === 'pen' ||
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches);

    if (isCoarsePointer) {
      clearCloseTimer();
      setOpenSafe(!trayOpen);
      return;
    }

    // Desktop mouse: direct click removes active reaction or toggles 'love'
    triggerReaction(userReaction ?? 'love');
  };

  return (
    <div
      ref={wrapperRef}
      className="relative inline-flex items-center"
      onClick={e => e.stopPropagation()}
      onPointerEnter={e => {
        if (e.pointerType === 'mouse') openTray();
      }}
      onPointerLeave={e => {
        if (e.pointerType === 'mouse') scheduleCloseTray();
      }}
    >
      {/* Floating 3-Reaction Tray with invisible pb-2 hover bridge */}
      {trayOpen && (
        <div
          role="toolbar"
          aria-label="Choose a reaction"
          onClick={e => e.stopPropagation()}
          onPointerEnter={e => {
            if (e.pointerType === 'mouse') openTray();
          }}
          onPointerLeave={e => {
            if (e.pointerType === 'mouse') scheduleCloseTray();
          }}
          className="absolute bottom-full right-0 z-50 pb-2"
        >
          <div className="flex items-center gap-1 rounded-full border border-border bg-surface/95 p-1 shadow-lg backdrop-blur-md">
            {REACTION_LIST.map(item => {
              const isSelected = userReaction === item.id;
              const count = counts[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.label} (${count})`}
                  aria-label={`${item.label} (${count})`}
                  aria-pressed={isSelected}
                  onClick={e => {
                    e.stopPropagation();
                    triggerReaction(item.id);
                    setOpenSafe(false);
                  }}
                  style={
                    isSelected
                      ? {
                          color: item.colorVar,
                          backgroundColor: item.bgVar,
                          borderColor: item.borderVar,
                        }
                      : undefined
                  }
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold tabular-nums transition-transform hover:scale-105',
                    isSelected
                      ? ''
                      : 'border-transparent text-text-muted hover:bg-bg hover:text-text',
                  )}
                >
                  <ReactionIcon
                    variant={item.id}
                    className="h-[18px] w-[18px]"
                    animate={isSelected && animNonce > 0}
                  />
                  {count > 0 && <span>{count}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Trigger Button matching original ♡ count footprint */}
      <button
        type="button"
        onPointerDown={e => {
          lastPointerTypeRef.current = e.pointerType || 'mouse';
        }}
        onClick={handleTriggerClick}
        aria-label={
          userReaction
            ? `${REACTION_META[userReaction].label} reaction active (${total} total)`
            : `React to post (${total} total)`
        }
        aria-expanded={trayOpen}
        style={
          activeMeta
            ? {
                color: activeMeta.colorVar,
                backgroundColor: activeMeta.bgVar,
              }
            : undefined
        }
        className={cn(
          'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium tabular-nums transition-colors',
          activeMeta ? '' : 'text-text-muted hover:bg-border/40 hover:text-text',
        )}
      >
        <ReactionIcon
          key={`${userReaction ?? 'idle'}-${animNonce}`}
          variant={userReaction ?? 'idle'}
          animate={Boolean(userReaction) && animNonce > 0}
        />
        <span>{total}</span>
      </button>
    </div>
  );
}

export interface CompactInlineReactionBarProps {
  summary: PostReactionSummary;
  onReact: (reactionType: ReactionType) => void;
}

/**
 * Pattern B (Non-Author Compact Card Footer): Ultra-compact inline 3-reaction strip.
 * Hides zero counts to stay clutter-free while highlighting the active reaction.
 */
export function CompactInlineReactionBar({
  summary,
  onReact,
}: CompactInlineReactionBarProps) {
  const { counts, userReaction } = summary;
  const [animNonce, setAnimNonce] = useState(0);
  const [lastTapped, setLastTapped] = useState<ReactionType | null>(null);

  return (
    <div
      className="flex items-center gap-1 shrink-0"
      role="group"
      aria-label="Post reactions"
      onClick={e => e.stopPropagation()}
    >
      {REACTION_LIST.map(item => {
        const isSelected = userReaction === item.id;
        const count = counts[item.id];
        return (
          <button
            key={item.id}
            type="button"
            title={`${item.label} (${count})`}
            aria-label={`${item.label} (${count})`}
            aria-pressed={isSelected}
            onClick={e => {
              e.stopPropagation();
              setLastTapped(item.id);
              setAnimNonce(n => n + 1);
              onReact(item.id);
            }}
            style={
              isSelected
                ? {
                    color: item.colorVar,
                    backgroundColor: item.bgVar,
                    borderColor: item.borderVar,
                  }
                : undefined
            }
            className={cn(
              'inline-flex items-center gap-1 rounded-full border px-1.5 py-1 text-[11px] font-medium leading-none tabular-nums transition-colors',
              isSelected
                ? ''
                : 'border-transparent bg-transparent text-text-muted hover:bg-border/40 hover:text-text',
            )}
          >
            <ReactionIcon
              key={`${item.id}-${isSelected && lastTapped === item.id ? animNonce : 0}`}
              variant={item.id}
              className="h-3.5 w-3.5"
              style={isSelected ? undefined : { color: 'currentColor' }}
              animate={isSelected && lastTapped === item.id && animNonce > 0}
            />
            {count > 0 && <span>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export interface ModalReactionBarProps {
  summary: PostReactionSummary;
  onReact: (reactionType: ReactionType) => void;
}

/**
 * Pattern A (Expanded Modal View): Inline 3-pill reaction bar showing each reaction icon and count.
 */
export function ModalReactionBar({ summary, onReact }: ModalReactionBarProps) {
  const { counts, userReaction } = summary;
  const [animNonce, setAnimNonce] = useState(0);
  const [lastTapped, setLastTapped] = useState<ReactionType | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Post reactions">
      {REACTION_LIST.map(item => {
        const isSelected = userReaction === item.id;
        const count = counts[item.id];
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => {
              setLastTapped(item.id);
              setAnimNonce(n => n + 1);
              onReact(item.id);
            }}
            style={
              isSelected
                ? {
                    color: item.colorVar,
                    backgroundColor: item.bgVar,
                    borderColor: item.borderVar,
                  }
                : undefined
            }
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-medium tabular-nums transition-colors',
              isSelected
                ? 'shadow-sm'
                : 'border-border bg-bg text-text-muted hover:border-border/80 hover:bg-surface hover:text-text',
            )}
          >
            <ReactionIcon
              key={`${item.id}-${isSelected && lastTapped === item.id ? animNonce : 0}`}
              variant={item.id}
              className="h-4 w-4 sm:h-5 sm:w-5"
              animate={isSelected && lastTapped === item.id && animNonce > 0}
            />
            <span>{item.label}</span>
            <span className="opacity-85">({count})</span>
          </button>
        );
      })}
    </div>
  );
}
