'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Bookmark,
  CloudOff,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Pencil,
  StickyNote,
  Trash2,
  Users,
} from 'lucide-react';
import { Post, PostType, PostVisibility, ReactionType } from '@/types';
import { getSkill } from '@/config/skills';
import { getPostReactionSummary } from '@/lib/db/posts';
import {
  CompactInlineReactionBar,
  CompactPostReactionControl,
} from '@/components/board/PostReactions';
import { Badge } from '@/components/ui/Badge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn, formatRelativeTime } from '@/lib/utils';

export interface PostCardProps {
  post: Post;
  isOwner?: boolean;
  isBookmarked?: boolean;
  onSelect?: (post: Post) => void;
  onToggleBookmark?: (postId: string) => void;
  onReact?: (postId: string, reactionType: ReactionType) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (postId: string) => void;
}

const typeMeta: Record<
  PostType,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeVariant: 'primary' | 'accent' | 'success';
  }
> = {
  pin: { label: 'Pin', icon: ImageIcon, badgeVariant: 'accent' },
  note: { label: 'Note', icon: StickyNote, badgeVariant: 'primary' },
  hybrid: { label: 'Hybrid', icon: Layers, badgeVariant: 'success' },
};

function stripMarkdownPreview(markdown: string): string {
  return markdown
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/-\s+\[x\]\s+/gi, '☑ ')
    .replace(/-\s+\[\s\]\s+/g, '☐ ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export function PostCard({
  post,
  isOwner = false,
  isBookmarked = false,
  onSelect,
  onToggleBookmark,
  onReact,
  onEdit,
  onDelete,
}: PostCardProps) {
  const [reactionTrayOpen, setReactionTrayOpen] = useState(false);
  const meta = typeMeta[post.type] ?? typeMeta.note;
  const TypeIcon = meta.icon;
  const skill = post.skill_tag ? getSkill(post.skill_tag) : undefined;
  const visibility: PostVisibility =
    post.visibility ?? (post.is_public && !post.is_private ? 'public' : 'private');
  const authorName =
    post.profiles?.full_name ||
    (post.profiles?.username ? `@${post.profiles.username}` : 'Adventurer');
  const authorHref = post.profiles?.username
    ? `/u/${encodeURIComponent(post.profiles.username)}`
    : undefined;
  const previewText = post.content ? stripMarkdownPreview(post.content) : '';
  const reactionSummary = getPostReactionSummary(post);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      onClick={() => onSelect?.(post)}
      className={cn(
        'group relative mb-4 break-inside-avoid cursor-pointer rounded-2xl border border-border bg-surface shadow-sm',
        'transition-all duration-200 hover:-translate-y-1 hover:border-primary/45 hover:shadow-lg',
        reactionTrayOpen && 'z-30',
      )}
    >
      {/* Visual Header for Pin & Hybrid */}
      {post.image_url && (
        <div className="relative overflow-hidden rounded-t-2xl bg-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image_url}
            alt={post.title}
            loading="lazy"
            className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
              <TypeIcon className="h-3 w-3" />
              {meta.label}
            </span>
          </div>
          {post.external_link && (
            <a
              href={post.external_link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              aria-label="Open external resource"
              className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Card Body */}
      <div className="p-4">
        {/* Top Metadata Row */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {!post.image_url && (
              <Badge variant={meta.badgeVariant} size="sm">
                <TypeIcon className="h-3 w-3" />
                {meta.label}
              </Badge>
            )}
            {skill && (
              <Badge variant="outline" size="sm" className={skill.color}>
                {skill.title}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {post.is_offline_pending && (
              <span
                title="Stored locally — uploads automatically when back online"
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
              >
                <CloudOff className="h-3 w-3 shrink-0" />
                Saved offline • Will sync
              </span>
            )}
            <span
              title={
                visibility === 'public'
                  ? 'Public post'
                  : visibility === 'preferable'
                    ? 'Preferable — shared with selected users'
                    : 'Private post'
              }
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                visibility === 'public'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : visibility === 'preferable'
                    ? 'bg-accent/15 text-accent'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
              )}
            >
              {visibility === 'public' ? (
                <Globe className="h-3 w-3" />
              ) : visibility === 'preferable' ? (
                <Users className="h-3 w-3" />
              ) : (
                <Lock className="h-3 w-3" />
              )}
              {visibility === 'public'
                ? 'Public'
                : visibility === 'preferable'
                  ? 'Preferable'
                  : 'Private'}
            </span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-base font-semibold leading-snug text-text transition-colors group-hover:text-primary">
          {post.title}
        </h3>

        {/* Content Excerpt */}
        {previewText && (
          <p className="mt-2 whitespace-pre-wrap break-words line-clamp-4 text-xs leading-relaxed text-text-muted">
            {previewText}
          </p>
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 4).map(tag => (
              <span
                key={tag}
                className="rounded-md bg-bg px-2 py-0.5 text-[11px] font-medium text-text-muted border border-border/70"
              >
                #{tag}
              </span>
            ))}
            {post.tags.length > 4 && (
              <span className="px-1 py-0.5 text-[11px] text-text-muted">
                +{post.tags.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Footer: Author & Actions */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
          {authorHref ? (
            <Link
              href={authorHref}
              onClick={e => e.stopPropagation()}
              className="flex items-center gap-2 min-w-0 flex-1 rounded-lg py-0.5 pr-1 transition-colors hover:text-primary"
            >
              <UserAvatar
                src={post.profiles?.avatar_url}
                name={post.profiles?.full_name}
                username={post.profiles?.username}
                size="xs"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-text hover:text-primary">
                  {authorName}
                </p>
                <p className="text-[10px] text-text-muted">{formatRelativeTime(post.created_at)}</p>
              </div>
            </Link>
          ) : (
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <UserAvatar
                src={post.profiles?.avatar_url}
                name={post.profiles?.full_name}
                username={post.profiles?.username}
                size="xs"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-text">{authorName}</p>
                <p className="text-[10px] text-text-muted">{formatRelativeTime(post.created_at)}</p>
              </div>
            </div>
          )}

          <div className="shrink-0 flex items-center gap-1.5">
            {!post.is_offline_pending && (
              <>
                {isOwner ? (
                  <CompactPostReactionControl
                    summary={reactionSummary}
                    onReact={reactionType => onReact?.(post.id, reactionType)}
                    onTrayOpenChange={setReactionTrayOpen}
                  />
                ) : (
                  <CompactInlineReactionBar
                    summary={reactionSummary}
                    onReact={reactionType => onReact?.(post.id, reactionType)}
                  />
                )}

                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onToggleBookmark?.(post.id);
                  }}
                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
                  className={cn(
                    'rounded-lg p-1.5 transition-colors',
                    isBookmarked
                      ? 'bg-primary/15 text-primary'
                      : 'text-text-muted hover:bg-border/40 hover:text-text',
                  )}
                >
                  <Bookmark className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')} />
                </button>
              </>
            )}

            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onEdit?.(post);
                  }}
                  aria-label="Edit post"
                  className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-primary/15 hover:text-primary"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onDelete?.(post.id);
                  }}
                  aria-label="Delete post"
                  className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-rose-500/15 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
