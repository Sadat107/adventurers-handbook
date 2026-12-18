'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  Globe,
  Heading2,
  Image as ImageIcon,
  Layers,
  Link2,
  List,
  Lock,
  Plus,
  StickyNote,
  Tag,
  Upload,
  Users,
  WifiOff,
  X,
  Bold,
  LogIn,
} from 'lucide-react';
import { Post, PostType, PostVisibility, ShareRecipient } from '@/types';
import { skills } from '@/config/skills';
import { createPost, updatePost } from '@/lib/db/posts';
import { getPostShareRecipients } from '@/lib/db/privacy';
import { deleteStorageFile, POST_IMAGES_BUCKET, uploadPostImage } from '@/lib/db/storage';
import { mockProfile } from '@/lib/db/mock/mockData';
import { useAuth } from '@/lib/hooks/useAuth';
import { useNetworkStatus } from '@/lib/network';
import {
  addOfflinePrivateNote,
  offlineNoteToPost,
  updateOfflinePrivateNote,
} from '@/lib/offlineNotes';
import { useToastContext } from '@/components/ui/Toast';
import { RecipientPicker } from '@/components/board/RecipientPicker';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

export interface PostCreatorProps {
  initialPost?: Post;
  defaultType?: PostType;
  defaultSkillTag?: string;
  onSuccess?: (post?: Post) => void;
  onCancel?: () => void;
}

const POST_TYPES: {
  id: PostType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'pin',
    label: 'Pin',
    description: 'Visual inspiration, photo & link',
    icon: ImageIcon,
  },
  {
    id: 'note',
    label: 'Note',
    description: 'Markdown journal & checklists',
    icon: StickyNote,
  },
  {
    id: 'hybrid',
    label: 'Hybrid',
    description: 'Image + structured Markdown notes',
    icon: Layers,
  },
];

export function PostCreator({
  initialPost,
  defaultType = 'pin',
  defaultSkillTag = '',
  onSuccess,
  onCancel,
}: PostCreatorProps) {
  const isEditing = Boolean(initialPost);
  const isEditingOfflineNote = Boolean(initialPost?.is_offline_pending);
  const { user, isMockMode } = useAuth();
  const { isOffline } = useNetworkStatus();
  const isOfflineLocked = isOffline && !isMockMode;
  const effectiveUser = user ?? (isMockMode ? mockProfile : null);
  const { addToast } = useToastContext();

  const [type, setType] = useState<PostType>(
    isOfflineLocked || isEditingOfflineNote ? 'note' : (initialPost?.type ?? defaultType),
  );
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [content, setContent] = useState(initialPost?.content ?? '');
  const [imageUrl, setImageUrl] = useState(initialPost?.image_url ?? '');
  const [externalLink, setExternalLink] = useState(initialPost?.external_link ?? '');
  const [skillTag, setSkillTag] = useState(initialPost?.skill_tag ?? defaultSkillTag);
  const [tags, setTags] = useState<string[]>(initialPost?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>(
    isOfflineLocked || isEditingOfflineNote
      ? 'private'
      : (initialPost?.visibility ?? (initialPost?.is_public === false ? 'private' : 'public')),
  );
  const [selectedRecipients, setSelectedRecipients] = useState<ShareRecipient[]>([]);
  const [loadingRecipients, setLoadingRecipients] = useState(false);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOfflineLocked || isEditingOfflineNote) {
      setType('note');
      setVisibility('private');
    }
  }, [isOfflineLocked, isEditingOfflineNote]);

  useEffect(() => {
    if (!initialPost) return;
    setType(initialPost.type ?? defaultType);
    setTitle(initialPost.title ?? '');
    setContent(initialPost.content ?? '');
    setImageUrl(initialPost.image_url ?? '');
    setExternalLink(initialPost.external_link ?? '');
    setSkillTag(initialPost.skill_tag ?? defaultSkillTag);
    setTags(initialPost.tags ?? []);
    setVisibility(
      initialPost.visibility ?? (initialPost.is_public === false ? 'private' : 'public'),
    );
  }, [initialPost, defaultType, defaultSkillTag]);

  useEffect(() => {
    if (!isEditing || !initialPost?.id) return;
    let cancelled = false;
    setLoadingRecipients(true);
    getPostShareRecipients(initialPost.id, effectiveUser?.id)
      .then(list => {
        if (!cancelled) setSelectedRecipients(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingRecipients(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEditing, initialPost?.id, effectiveUser?.id]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const uploadedSessionUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      const orphans = uploadedSessionUrlsRef.current.filter(
        u => u !== initialPost?.image_url,
      );
      uploadedSessionUrlsRef.current = [];
      if (orphans.length > 0) {
        void Promise.all(orphans.map(u => deleteStorageFile(POST_IMAGES_BUCKET, u)));
      }
    };
  }, [initialPost?.image_url]);

  const showImageSection = type === 'pin' || type === 'hybrid';
  const showLinkSection = type === 'pin' || type === 'hybrid';
  const showNotesSection = type === 'note' || type === 'hybrid' || (type === 'pin' && Boolean(content));

  const addTagsFromText = (raw: string) => {
    const parsed = raw
      .split(',')
      .map(t => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);
    if (parsed.length === 0) return;
    setTags(prev => Array.from(new Set([...prev, ...parsed])));
    setTagInput('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTagsFromText(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags(prev => prev.slice(0, -1));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(prev => prev.filter(t => t !== tagToRemove));
  };

  const insertMarkdownSnippet = (snippet: string, cursorBack = 0) => {
    const el = textareaRef.current;
    if (!el) {
      setContent(prev => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const prefix = start > 0 && content[start - 1] !== '\n' && snippet.startsWith('\n') === false ? '' : '';
    const nextValue = content.slice(0, start) + prefix + snippet + content.slice(end);
    setContent(nextValue);

    requestAnimationFrame(() => {
      el.focus();
      const pos = start + prefix.length + snippet.length - cursorBack;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ownerId = effectiveUser?.id || 'mock-user-001';
    setUploadingImage(true);
    try {
      const { url, error } = await uploadPostImage(file, ownerId);
      if (error || !url) {
        addToast('error', 'Image upload failed', error?.message || 'Could not upload image.');
        return;
      }
      if (!url.startsWith('data:') && !url.startsWith('blob:')) {
        uploadedSessionUrlsRef.current.push(url);
      }
      setImageUrl(url);
      addToast(
        'success',
        'Image ready',
        isMockMode ? 'Attached local preview in Demo Mode.' : 'Uploaded to Supabase Storage.',
      );
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!effectiveUser) {
      addToast('warning', 'Sign in required', 'Please sign in before creating or editing posts.');
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    const trimmedImage = imageUrl.trim();
    const trimmedLink = externalLink.trim();

    if (!trimmedTitle) {
      addToast('warning', 'Title required', 'Give your post a concise, descriptive title.');
      return;
    }

    if (type === 'pin' && !trimmedImage && !trimmedLink) {
      addToast('warning', 'Visual or link needed', 'Add an image URL, upload an image, or attach a link for a Pin.');
      return;
    }

    if (type === 'note' && !trimmedContent) {
      addToast('warning', 'Note content required', 'Write some Markdown notes or checklist items for your Note.');
      return;
    }

    if (type === 'hybrid' && !trimmedImage && !trimmedContent) {
      addToast('warning', 'Content required', 'Add an image or structured Markdown notes for your Hybrid post.');
      return;
    }

    if (visibility === 'preferable' && selectedRecipients.length === 0) {
      addToast(
        'warning',
        'Select at least one recipient',
        'Choose who can see a Preferable post, or switch visibility to Private.',
      );
      return;
    }

    // Merge any unsubmitted text in tagInput
    const pendingTags = tagInput
      .split(',')
      .map(t => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);
    const finalTags = Array.from(new Set([...tags, ...pendingTags]));
    const isPublicFlag = visibility === 'public';
    const recipientIds = visibility === 'preferable' ? selectedRecipients.map(r => r.id) : [];

    setSubmitting(true);
    try {
      let savedPost: Post | undefined;

      if (isEditingOfflineNote && initialPost) {
        const updatedOffline = updateOfflinePrivateNote(effectiveUser.id, initialPost.id, {
          title: trimmedTitle,
          content: trimmedContent,
          tags: finalTags,
          skill_category: skillTag || undefined,
        });
        if (!updatedOffline) {
          addToast('error', 'Update failed', 'Could not locate offline note.');
          return;
        }
        savedPost = offlineNoteToPost(updatedOffline, effectiveUser);
        addToast('success', 'Offline note updated', `"${trimmedTitle}" will sync when back online.`);
      } else if (isOfflineLocked) {
        if (isEditing) {
          addToast(
            'warning',
            'Offline mode',
            'Reconnect to edit previously published posts. You can create new Private Notes offline.',
          );
          return;
        }
        const createdOffline = addOfflinePrivateNote(effectiveUser.id, {
          title: trimmedTitle,
          content: trimmedContent,
          tags: finalTags,
          skill_category: skillTag || undefined,
        });
        savedPost = offlineNoteToPost(createdOffline, effectiveUser);
        addToast(
          'success',
          'Saved offline • Will sync',
          `"${trimmedTitle}" will upload automatically when you reconnect.`,
        );
        setTitle('');
        setContent('');
        setImageUrl('');
        setExternalLink('');
        setTags([]);
        setTagInput('');
      } else if (isEditing && initialPost) {
        const nextImageValue = showImageSection ? trimmedImage || null : null;
        const updates: Partial<Post> = {
          type,
          title: trimmedTitle,
          content: trimmedContent || undefined,
          image_url: nextImageValue,
          external_link: showLinkSection ? trimmedLink || undefined : undefined,
          skill_tag: skillTag || undefined,
          tags: finalTags,
          visibility,
          is_public: isPublicFlag,
          is_private: !isPublicFlag,
          shared_with_user_ids: recipientIds,
        };
        const { updatedAt, error } = await updatePost(initialPost.id, updates, effectiveUser.id);

        if (error) {
          // Clean up any newly uploaded orphan images from this failed edit attempt
          const orphanUploads = uploadedSessionUrlsRef.current.filter(
            u => u !== initialPost.image_url,
          );
          uploadedSessionUrlsRef.current = [];
          await Promise.all(orphanUploads.map(u => deleteStorageFile(POST_IMAGES_BUCKET, u)));
          addToast('error', 'Update failed', error.message);
          return;
        }

        // Remove any intermediate session uploads replaced before saving
        const discardedUploads = uploadedSessionUrlsRef.current.filter(
          u => u !== nextImageValue && u !== initialPost.image_url,
        );
        uploadedSessionUrlsRef.current = [];
        if (discardedUploads.length > 0) {
          await Promise.all(discardedUploads.map(u => deleteStorageFile(POST_IMAGES_BUCKET, u)));
        }

        const timestamp = updatedAt ?? new Date().toISOString();
        savedPost = {
          ...initialPost,
          ...updates,
          created_at: timestamp,
          updated_at: timestamp,
        };
        addToast('success', 'Post updated', `"${trimmedTitle}" has been saved.`);
      } else {
        const nextImageValue = showImageSection ? trimmedImage || undefined : undefined;
        const { data, error } = await createPost({
          user_id: effectiveUser.id,
          type,
          title: trimmedTitle,
          content: trimmedContent || undefined,
          image_url: nextImageValue,
          external_link: showLinkSection ? trimmedLink || undefined : undefined,
          skill_tag: skillTag || undefined,
          tags: finalTags,
          visibility,
          is_public: isPublicFlag,
          is_private: !isPublicFlag,
          shared_with_user_ids: recipientIds,
          profiles: {
            id: effectiveUser.id,
            username: effectiveUser.username,
            full_name: effectiveUser.full_name,
            avatar_url: effectiveUser.avatar_url,
            avatar_path: effectiveUser.avatar_path,
            avatar_visibility: effectiveUser.avatar_visibility,
            show_display_name: effectiveUser.show_display_name,
          },
        });

        if (error || !data) {
          // Roll back any newly uploaded orphan image(s) if post creation failed
          const rollbackUrls = Array.from(
            new Set(
              [...uploadedSessionUrlsRef.current, nextImageValue].filter(
                (u): u is string => Boolean(u),
              ),
            ),
          );
          uploadedSessionUrlsRef.current = [];
          await Promise.all(rollbackUrls.map(u => deleteStorageFile(POST_IMAGES_BUCKET, u)));
          addToast('error', 'Creation failed', error?.message || 'Could not publish post.');
          return;
        }

        // Remove any discarded intermediate uploads if user re-uploaded before publishing
        const discardedUploads = uploadedSessionUrlsRef.current.filter(u => u !== nextImageValue);
        uploadedSessionUrlsRef.current = [];
        if (discardedUploads.length > 0) {
          await Promise.all(discardedUploads.map(u => deleteStorageFile(POST_IMAGES_BUCKET, u)));
        }

        savedPost = data;
        addToast('success', 'Published to Board', `"${trimmedTitle}" was added.`);
        setTitle('');
        setContent('');
        setImageUrl('');
        setExternalLink('');
        setTags([]);
        setTagInput('');
      }

      onSuccess?.(savedPost);
    } finally {
      setSubmitting(false);
    }
  };

  if (!effectiveUser) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center">
        <h3 className="text-lg font-semibold text-text">Sign in to post on the Board</h3>
        <p className="mt-1.5 text-sm text-text-muted">
          Create visual pins, Markdown notes, and private study checklists tied to your account.
        </p>
        <div className="mt-5 flex justify-center">
          <Link href="/auth">
            <Button variant="primary" leftIcon={<LogIn className="h-4 w-4" />}>
              Sign In / Create Account
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {(isOfflineLocked || isEditingOfflineNote) && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-text">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
          <div>
            <p className="font-semibold">Offline mode — Private Notes only</p>
            <p className="mt-0.5 text-text-muted">
              Your note is stored locally on this device and will sync automatically to your account as soon as you reconnect.
            </p>
          </div>
        </div>
      )}

      {/* Post Type Selector */}
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-text-muted">
          Post Type
        </label>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {POST_TYPES.map(item => {
            const Icon = item.icon;
            const active = type === item.id;
            const disabled = (isOfflineLocked || isEditingOfflineNote) && item.id !== 'note';
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setType(item.id)}
                className={cn(
                  'flex items-start gap-3 rounded-xl border p-3 text-left transition-all',
                  active
                    ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                    : 'border-border bg-bg hover:border-primary/40',
                  disabled && 'cursor-not-allowed opacity-45 hover:border-border',
                )}
              >
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    active ? 'bg-primary text-white' : 'bg-surface text-text-muted border border-border',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className={cn('text-sm font-semibold', active ? 'text-primary' : 'text-text')}>
                    {item.label}
                  </p>
                  <p className="text-xs text-text-muted leading-snug">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Title */}
      <div>
        <label htmlFor="post-title" className="mb-1.5 block text-sm font-medium text-text">
          Title <span className="text-rose-500">*</span>
        </label>
        <input
          id="post-title"
          type="text"
          required
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder={
            type === 'pin'
              ? 'e.g., Thuluth Proportions Reference'
              : type === 'note'
                ? 'e.g., Surah Al-Fatihah Root Study'
                : 'e.g., Rainy Day Bhuna Khichuri Blueprint'
          }
          className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {/* Image Upload + URL (Pin & Hybrid) */}
      {showImageSection && (
        <div className="space-y-2.5 rounded-2xl border border-border bg-bg/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label htmlFor="post-image-url" className="block text-sm font-medium text-text">
                Image {type === 'pin' ? '(Upload or URL)' : '(Optional Visual)'}
              </label>
              <span className="text-[11px] font-normal text-text-muted">
                Max 25 MB • Auto-optimized
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<Upload className="h-3.5 w-3.5" />}
              >
                {uploadingImage ? 'Uploading...' : 'Upload Image'}
              </Button>
            </div>
          </div>

          <input
            id="post-image-url"
            type="url"
            value={imageUrl}
            onChange={e => setImageUrl(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />

          {imageUrl && (
            <div className="relative mt-2 overflow-hidden rounded-xl border border-border bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Post visual preview"
                className="max-h-56 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setImageUrl('')}
                aria-label="Remove image"
                className="absolute right-2 top-2 rounded-full bg-black/65 p-1.5 text-white transition-colors hover:bg-black/85"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Markdown Notes + Checklist Toolbar (Note & Hybrid, or Pin caption) */}
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="post-content" className="text-sm font-medium text-text">
            {type === 'pin' ? 'Caption / Context (Optional)' : 'Markdown Notes & Checklists'}
          </label>
          {showNotesSection && (
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-bg p-1">
              <button
                type="button"
                onClick={() => insertMarkdownSnippet('\n- [ ] ', 0)}
                title="Insert checklist item"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-surface hover:text-text"
              >
                <CheckSquare className="h-3.5 w-3.5 text-primary" />
                Checklist
              </button>
              <button
                type="button"
                onClick={() => insertMarkdownSnippet('\n## ', 0)}
                title="Insert heading"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-surface hover:text-text"
              >
                <Heading2 className="h-3.5 w-3.5" />
                Heading
              </button>
              <button
                type="button"
                onClick={() => insertMarkdownSnippet('**bold**', 2)}
                title="Insert bold text"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-surface hover:text-text"
              >
                <Bold className="h-3.5 w-3.5" />
                Bold
              </button>
              <button
                type="button"
                onClick={() => insertMarkdownSnippet('\n- ', 0)}
                title="Insert bullet list"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-surface hover:text-text"
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          )}
        </div>
        <textarea
          ref={textareaRef}
          id="post-content"
          rows={type === 'pin' ? 3 : 7}
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder={
            type === 'pin'
              ? 'Add quick thoughts or source details...'
              : 'Write in Markdown...\n\n## Practice Checklist\n- [ ] Step one\n- [ ] Step two'
          }
          className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 font-sans text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {/* External Link (Pin & Hybrid) */}
      {showLinkSection && (
        <div>
          <label htmlFor="post-link" className="mb-1.5 block text-sm font-medium text-text">
            External Link (Optional)
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              id="post-link"
              type="url"
              value={externalLink}
              onChange={e => setExternalLink(e.target.value)}
              placeholder="https://example.com/resource"
              className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      )}

      {/* Skill Branch + Full-Width Visibility Row */}
      <div className="space-y-4">
        <div>
          <label htmlFor="post-skill" className="mb-1.5 block text-sm font-medium text-text">
            Skill Branch
          </label>
          <select
            id="post-skill"
            value={skillTag}
            onChange={e => setSkillTag(e.target.value)}
            className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">General / Uncategorized</option>
            {skills.map(skill => (
              <option key={skill.slug} value={skill.slug}>
                {skill.title}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full">
          <span className="mb-1.5 block text-sm font-medium text-text">
            Visibility{' '}
            <span className="text-xs font-normal text-text-muted">
              (
              {visibility === 'public'
                ? 'Shown on Community Board'
                : visibility === 'preferable'
                  ? 'Shared with chosen users'
                  : 'Private — My Pins only'}
              )
            </span>
          </span>
          <div className="grid grid-cols-3 gap-2 w-full">
            <button
              type="button"
              disabled={isOfflineLocked || isEditingOfflineNote}
              onClick={() => !(isOfflineLocked || isEditingOfflineNote) && setVisibility('public')}
              className={cn(
                'w-full min-w-0 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 whitespace-nowrap text-xs sm:text-sm font-medium transition-colors',
                visibility === 'public'
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-bg text-text-muted hover:text-text',
                (isOfflineLocked || isEditingOfflineNote) && 'cursor-not-allowed opacity-45',
              )}
            >
              <Globe className="h-4 w-4 shrink-0" />
              <span>Public</span>
            </button>
            <button
              type="button"
              disabled={isOfflineLocked || isEditingOfflineNote}
              onClick={() => !(isOfflineLocked || isEditingOfflineNote) && setVisibility('preferable')}
              className={cn(
                'w-full min-w-0 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 whitespace-nowrap text-xs sm:text-sm font-medium transition-colors',
                visibility === 'preferable'
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border bg-bg text-text-muted hover:text-text',
                (isOfflineLocked || isEditingOfflineNote) && 'cursor-not-allowed opacity-45',
              )}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span>Preferable</span>
            </button>
            <button
              type="button"
              onClick={() => setVisibility('private')}
              className={cn(
                'w-full min-w-0 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 whitespace-nowrap text-xs sm:text-sm font-medium transition-colors',
                visibility === 'private'
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'border-border bg-bg text-text-muted hover:text-text',
              )}
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span>Private</span>
            </button>
          </div>
        </div>
      </div>

      {/* Preferable Custom Sharing Recipient Picker */}
      {visibility === 'preferable' && (
        <RecipientPicker
          currentUserId={effectiveUser.id}
          selected={selectedRecipients}
          onChange={setSelectedRecipients}
          label={
            loadingRecipients
              ? 'Loading current recipients...'
              : 'Share with Specific Adventurers'
          }
          helperText="Only you and the people selected below can see this entry in Shared with Me."
        />
      )}

      {/* Tags */}
      <div>
        <label htmlFor="post-tags" className="mb-1.5 block text-sm font-medium text-text">
          Tags
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              id="post-tags"
              type="text"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Type a tag and press Enter (e.g. thuluth, recipe)"
              className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => addTagsFromText(tagInput)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add
          </Button>
        </div>
        {tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {tags.map(tag => (
              <Badge key={tag} variant="primary" size="md" className="gap-1.5 pr-1.5">
                #{tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="rounded-full p-0.5 hover:bg-primary/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Submit Actions */}
      <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" isLoading={submitting}>
          {isEditing ? 'Save Changes' : 'Publish Post'}
        </Button>
      </div>
    </form>
  );
}
