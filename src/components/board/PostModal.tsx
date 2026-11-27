'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bookmark,
  ExternalLink,
  Globe,
  Heart,
  Image as ImageIcon,
  Layers,
  Lock,
  Pencil,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { Post } from '@/types';
import { getSkill } from '@/config/skills';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn, formatDate, getInitials } from '@/lib/utils';

export interface PostModalProps {
  post: Post;
  onClose: () => void;
  isOwner?: boolean;
  onDelete?: (postId: string) => void;
  onEdit?: (post: Post) => void;
  isBookmarked?: boolean;
  isLiked?: boolean;
  onToggleBookmark?: (postId: string) => void;
  onToggleLike?: (postId: string) => void;
}

export function PostModal({
  post,
  onClose,
  isOwner = false,
  onDelete,
  onEdit,
  isBookmarked = false,
  isLiked = false,
  onToggleBookmark,
  onToggleLike,
}: PostModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const skill = post.skill_tag ? getSkill(post.skill_tag) : undefined;
  const authorName = post.profiles?.full_name || post.profiles?.username || 'Adventurer';

  const TypeIcon =
    post.type === 'pin' ? ImageIcon : post.type === 'hybrid' ? Layers : StickyNote;
  const typeLabel =
    post.type === 'pin' ? 'Pin' : post.type === 'hybrid' ? 'Hybrid' : 'Note';

  return (
    <Modal isOpen={true} onClose={onClose} size="xl" title={post.title}>
      <div className="space-y-5">
        {/* Badges & Author Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {post.profiles?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.profiles.avatar_url}
                alt={authorName}
                className="h-9 w-9 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary border border-primary/25">
                {getInitials(authorName)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-text">{authorName}</p>
              <p className="text-xs text-text-muted">
                {post.profiles?.username ? `@${post.profiles.username} • ` : ''}
                {formatDate(post.created_at)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary" size="sm">
              <TypeIcon className="h-3 w-3" />
              {typeLabel}
            </Badge>
            {skill && (
              <Badge variant="outline" size="sm" className={skill.color}>
                {skill.title}
              </Badge>
            )}
            <Badge variant={post.is_public ? 'success' : 'warning'} size="sm">
              {post.is_public ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              {post.is_public ? 'Public' : 'Private'}
            </Badge>
          </div>
        </div>

        {/* Full Image */}
        {post.image_url && (
          <div className="overflow-hidden rounded-2xl border border-border bg-bg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt={post.title}
              className="max-h-[460px] w-full object-contain bg-bg"
            />
          </div>
        )}

        {/* Markdown + GFM Checklists */}
        {post.content && (
          <div className="rounded-2xl border border-border bg-bg/50 p-4 sm:p-5">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h1 className="mb-3 mt-4 first:mt-0 text-xl font-bold text-text">{children}</h1>
                ),
                h2: ({ children }) => (
                  <h2 className="mb-2.5 mt-4 first:mt-0 text-lg font-semibold text-text">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mb-2 mt-3 first:mt-0 text-base font-semibold text-text">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="mb-3 last:mb-0 text-sm leading-relaxed text-text">{children}</p>
                ),
                ul: ({ children }) => (
                  <ul className="mb-3 ml-4 list-disc space-y-1.5 text-sm text-text last:mb-0">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="mb-3 ml-5 list-decimal space-y-1.5 text-sm text-text last:mb-0">
                    {children}
                  </ol>
                ),
                li: ({ children, className }) => {
                  const isTask = className?.includes('task-list-item');
                  return (
                    <li
                      className={cn(
                        'leading-relaxed text-text',
                        isTask && 'list-none -ml-4 flex items-start gap-2',
                      )}
                    >
                      {children}
                    </li>
                  );
                },
                input: ({ type, checked }) => {
                  if (type === 'checkbox') {
                    return (
                      <input
                        type="checkbox"
                        checked={Boolean(checked)}
                        readOnly
                        className="mt-1 h-4 w-4 shrink-0 rounded border-border accent-primary"
                      />
                    );
                  }
                  return <input type={type} />;
                },
                blockquote: ({ children }) => (
                  <blockquote className="my-3 border-l-4 border-primary/50 pl-3.5 italic text-text-muted">
                    {children}
                  </blockquote>
                ),
                code: ({ children }) => (
                  <code className="rounded-md bg-surface px-1.5 py-0.5 text-xs font-mono text-primary border border-border">
                    {children}
                  </code>
                ),
                a: ({ href, children }) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline underline-offset-2 hover:text-primary-hover"
                  >
                    {children}
                  </a>
                ),
              }}
            >
              {post.content}
            </ReactMarkdown>
          </div>
        )}

        {/* External Link */}
        {post.external_link && (
          <a
            href={post.external_link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg px-4 py-3 text-sm font-medium text-primary transition-colors hover:border-primary/50 hover:bg-primary/5"
          >
            <span className="truncate">{post.external_link}</span>
            <ExternalLink className="h-4 w-4 shrink-0" />
          </a>
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map(tag => (
              <Badge key={tag} variant="default" size="sm">
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={isLiked ? 'danger' : 'outline'}
              size="sm"
              onClick={() => onToggleLike?.(post.id)}
              leftIcon={<Heart className={cn('h-4 w-4', isLiked && 'fill-current')} />}
            >
              {isLiked ? 'Liked' : 'Like'} ({post.likes_count ?? 0})
            </Button>

            <Button
              type="button"
              variant={isBookmarked ? 'primary' : 'outline'}
              size="sm"
              onClick={() => onToggleBookmark?.(post.id)}
              leftIcon={<Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current')} />}
            >
              {isBookmarked ? 'Saved' : 'Bookmark'}
            </Button>
          </div>

          {isOwner && (
            <div className="flex items-center gap-2">
              {onEdit && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onEdit(post)}
                  leftIcon={<Pencil className="h-4 w-4" />}
                >
                  Edit
                </Button>
              )}
              {onDelete && !confirmDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(true)}
                  className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-600"
                  leftIcon={<Trash2 className="h-4 w-4" />}
                >
                  Delete
                </Button>
              )}
              {onDelete && confirmDelete && (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDelete(post.id);
                    }}
                  >
                    Confirm Delete
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
