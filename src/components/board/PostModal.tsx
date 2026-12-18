'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bookmark,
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
import { Post, PostVisibility, ReactionType, ShareRecipient } from '@/types';
import { getSkill } from '@/config/skills';
import { getPostReactionSummary } from '@/lib/db/posts';
import { getPostShareRecipients } from '@/lib/db/privacy';
import { ModalReactionBar } from '@/components/board/PostReactions';
import { formatRecipientLabel } from '@/components/board/RecipientPicker';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn, formatDate } from '@/lib/utils';

export interface PostModalProps {
  post: Post;
  onClose: () => void;
  isOwner?: boolean;
  onDelete?: (postId: string) => void;
  onEdit?: (post: Post) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (postId: string) => void;
  onReact?: (postId: string, reactionType: ReactionType) => void;
}

export function PostModal({
  post,
  onClose,
  isOwner = false,
  onDelete,
  onEdit,
  isBookmarked = false,
  onToggleBookmark,
  onReact,
}: PostModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [recipients, setRecipients] = useState<ShareRecipient[]>([]);

  const skill = post.skill_tag ? getSkill(post.skill_tag) : undefined;
  const visibility: PostVisibility =
    post.visibility ?? (post.is_public && !post.is_private ? 'public' : 'private');
  const authorName =
    post.profiles?.full_name ||
    (post.profiles?.username ? `@${post.profiles.username}` : 'Adventurer');
  const authorHref = post.profiles?.username
    ? `/u/${encodeURIComponent(post.profiles.username)}`
    : undefined;

  useEffect(() => {
    if (!isOwner || visibility !== 'preferable') {
      setRecipients([]);
      return;
    }
    let cancelled = false;
    getPostShareRecipients(post.id, post.user_id).then(list => {
      if (!cancelled) setRecipients(list);
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner, visibility, post.id, post.user_id]);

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
            <UserAvatar
              src={post.profiles?.avatar_url}
              name={post.profiles?.full_name}
              username={post.profiles?.username}
              size="md"
              className="h-9 w-9 rounded-full"
            />
            <div className="min-w-0">
              {authorHref ? (
                <Link
                  href={authorHref}
                  onClick={onClose}
                  className="block truncate text-sm font-semibold text-text hover:text-primary hover:underline"
                >
                  {authorName}
                </Link>
              ) : (
                <p className="truncate text-sm font-semibold text-text">{authorName}</p>
              )}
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
            <Badge
              variant={
                visibility === 'public'
                  ? 'success'
                  : visibility === 'preferable'
                    ? 'accent'
                    : 'warning'
              }
              size="sm"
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
            </Badge>
          </div>
        </div>

        {/* Owner View of Preferable Share Recipients */}
        {isOwner && visibility === 'preferable' && (
          <div className="rounded-2xl border border-border bg-bg/60 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text">
                <Users className="h-3.5 w-3.5 text-accent" />
                Shared with ({recipients.length})
              </span>
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(post)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Edit Recipients
                </button>
              )}
            </div>
            {recipients.length === 0 ? (
              <p className="text-xs text-text-muted">
                No recipients currently selected. Click Edit Recipients to add adventurers.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {recipients.map(r => (
                  <span
                    key={r.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-text"
                  >
                    <UserAvatar
                      src={r.avatar_url}
                      name={r.display_name}
                      username={r.username}
                      size="xs"
                      className="h-4 w-4 text-[8px]"
                    />
                    {formatRecipientLabel(r)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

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
          <div className="rounded-2xl border border-border bg-bg/50 p-4 sm:p-5 break-words">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h1 className="mb-3 mt-4 first:mt-0 whitespace-pre-wrap break-words text-xl font-bold text-text">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="mb-2.5 mt-4 first:mt-0 whitespace-pre-wrap break-words text-lg font-semibold text-text">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mb-2 mt-3 first:mt-0 whitespace-pre-wrap break-words text-base font-semibold text-text">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="mb-3 last:mb-0 whitespace-pre-wrap break-words text-sm leading-relaxed text-text">
                    {children}
                  </p>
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
                        'whitespace-pre-wrap break-words leading-relaxed text-text',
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
                  <blockquote className="my-3 border-l-4 border-primary/50 pl-3.5 whitespace-pre-wrap break-words italic text-text-muted">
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
              {post.content
                .replace(/\r\n/g, '\n')
                .split(/(```[\s\S]*?```)/g)
                .map((segment, idx) =>
                  idx % 2 === 1
                    ? segment
                    : segment.replace(
                        /\n{3,}/g,
                        match => `\n\n${'\u00A0\n\n'.repeat(match.length - 2)}`,
                      ),
                )
                .join('')}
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
          <div className="flex flex-wrap items-center gap-2.5">
            {post.is_offline_pending ? (
              <Badge variant="warning" size="sm">
                Saved offline • Will sync automatically when online
              </Badge>
            ) : (
              <>
                <ModalReactionBar
                  summary={getPostReactionSummary(post)}
                  onReact={reactionType => onReact?.(post.id, reactionType)}
                />

                <Button
                  type="button"
                  variant={isBookmarked ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => onToggleBookmark?.(post.id)}
                  leftIcon={<Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current')} />}
                >
                  {isBookmarked ? 'Saved' : 'Bookmark'}
                </Button>
              </>
            )}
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
