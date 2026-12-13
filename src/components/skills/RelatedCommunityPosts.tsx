'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, Heart, Image as ImageIcon, Layers, PlusCircle, Sparkles } from 'lucide-react';
import { Post, PostType } from '@/types';
import { getSkill } from '@/config/skills';
import { deletePost, getPublicPosts } from '@/lib/db/posts';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { PostModal } from '@/components/board/PostModal';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { formatRelativeTime } from '@/lib/utils';

const typeBadgeMeta: Record<PostType, { label: string; icon: React.ReactNode }> = {
  pin: { label: 'Pin', icon: <ImageIcon className="h-3 w-3" /> },
  note: { label: 'Note', icon: <FileText className="h-3 w-3" /> },
  hybrid: { label: 'Hybrid', icon: <Layers className="h-3 w-3" /> },
};

export interface RelatedCommunityPostsProps {
  skillSlug: string;
  skillTitle?: string;
}

export function RelatedCommunityPosts({ skillSlug, skillTitle: skillTitleProp }: RelatedCommunityPostsProps) {
  const skillTitle = skillTitleProp ?? getSkill(skillSlug)?.title ?? skillSlug;
  const { user } = useAuth();
  const { addToast } = useToastContext();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPublicPosts(skillSlug, user?.id);
      setPosts(data);
    } finally {
      setLoading(false);
    }
  }, [skillSlug, user?.id]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleDelete = async (postId: string) => {
    const { error } = await deletePost(postId);
    if (error) {
      addToast('error', 'Failed to delete post', error.message);
      return;
    }
    setPosts(prev => prev.filter(p => p.id !== postId));
    setSelectedPost(null);
    addToast('success', 'Post deleted');
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent" />
                {skillTitle} Community Inspiration
              </CardTitle>
              <CardDescription className="mt-1">
                Public pins, study notes, and blueprints shared by fellow adventurers.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Link href={`/board?create=1&skill=${encodeURIComponent(skillSlug)}`}>
                <Button size="sm" variant="outline" leftIcon={<PlusCircle className="h-4 w-4" />}>
                  Share Note
                </Button>
              </Link>
              <Link href="/board">
                <Button size="sm" variant="ghost" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View Board
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-44 w-full" rounded="xl" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 text-center">
              <p className="text-sm font-medium text-text">
                No public {skillTitle} posts yet.
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Be the first to share your {skillTitle.toLowerCase()} practice notes or inspiration!
              </p>
              <Link href={`/board?create=1&skill=${encodeURIComponent(skillSlug)}`} className="mt-4">
                <Button size="sm" variant="primary" leftIcon={<PlusCircle className="h-4 w-4" />}>
                  Create First Post
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {posts.slice(0, 6).map(post => {
                const authorName =
                  post.profiles?.full_name ||
                  (post.profiles?.username ? `@${post.profiles.username}` : 'Adventurer');
                const badgeInfo = typeBadgeMeta[post.type] ?? typeBadgeMeta.note;

                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setSelectedPost(post)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-border bg-bg/50 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {post.image_url && (
                      <div className="relative h-32 w-full overflow-hidden bg-border/30">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.image_url}
                          alt={post.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="primary" size="sm">
                            {badgeInfo.icon}
                            {badgeInfo.label}
                          </Badge>
                          <span className="text-[11px] text-text-muted">
                            {formatRelativeTime(post.created_at)}
                          </span>
                        </div>

                        <h4 className="mt-2.5 line-clamp-2 text-sm font-semibold text-text group-hover:text-primary">
                          {post.title}
                        </h4>

                        {post.content && (
                          <p className="mt-1.5 whitespace-pre-wrap break-words line-clamp-2 text-xs leading-relaxed text-text-muted">
                            {post.content.replace(/[#*`\[\]]/g, '')}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-text-muted">
                        <span className="flex items-center gap-1.5 truncate">
                          <UserAvatar
                            src={post.profiles?.avatar_url}
                            name={post.profiles?.full_name}
                            username={post.profiles?.username}
                            size="xs"
                            className="h-5 w-5 text-[10px]"
                          />
                          <span className="truncate font-medium">{authorName}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5 text-rose-500" />
                          {post.likes_count ?? 0}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedPost && (
        <PostModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          isOwner={Boolean(user && selectedPost.user_id === user.id)}
          onDelete={() => handleDelete(selectedPost.id)}
        />
      )}
    </>
  );
}
