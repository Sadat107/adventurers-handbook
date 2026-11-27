'use client';

import React, { useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { Post } from '@/types';
import { PostCard } from '@/components/board/PostCard';
import { PostModal } from '@/components/board/PostModal';

export interface MasonryGridProps {
  posts: Post[];
  currentUserId?: string;
  bookmarkedIds?: string[];
  likedIds?: string[];
  onToggleBookmark?: (postId: string) => void;
  onToggleLike?: (postId: string) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (postId: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function MasonryGrid({
  posts,
  currentUserId,
  bookmarkedIds = [],
  likedIds = [],
  onToggleBookmark,
  onToggleLike,
  onEdit,
  onDelete,
  emptyTitle = 'No posts found',
  emptyDescription = 'Try adjusting your filters or create a new Pin, Note, or Hybrid post.',
}: MasonryGridProps) {
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const activePost = selectedPost
    ? posts.find(p => p.id === selectedPost.id) ?? selectedPost
    : null;

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <LayoutGrid className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-text">{emptyTitle}</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-text-muted">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
        {posts.map(post => {
          const isOwner = Boolean(currentUserId && post.user_id === currentUserId);
          return (
            <PostCard
              key={post.id}
              post={post}
              isOwner={isOwner}
              isBookmarked={bookmarkedIds.includes(post.id)}
              isLiked={likedIds.includes(post.id)}
              onSelect={setSelectedPost}
              onToggleBookmark={onToggleBookmark}
              onToggleLike={onToggleLike}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          );
        })}
      </div>

      {activePost && (
        <PostModal
          post={activePost}
          onClose={() => setSelectedPost(null)}
          isOwner={Boolean(currentUserId && activePost.user_id === currentUserId)}
          isBookmarked={bookmarkedIds.includes(activePost.id)}
          isLiked={likedIds.includes(activePost.id)}
          onToggleBookmark={onToggleBookmark}
          onToggleLike={onToggleLike}
          onEdit={post => {
            setSelectedPost(null);
            onEdit?.(post);
          }}
          onDelete={id => {
            setSelectedPost(null);
            onDelete?.(id);
          }}
        />
      )}
    </>
  );
}
