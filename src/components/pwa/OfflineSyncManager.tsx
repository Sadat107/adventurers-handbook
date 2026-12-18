'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useNetworkStatus } from '@/lib/network';
import { syncOfflinePrivateNotes } from '@/lib/offlineNotes';
import { syncPendingThemeToSupabase } from '@/lib/themeStorage';
import { useToastContext } from '@/components/ui/Toast';
import { isMockMode } from '@/lib/db/client';
import { mockProfile } from '@/lib/db/mock/mockData';

/**
 * Listens for network connectivity transitions and mounts to automatically
 * sync any pending offline theme changes and queued offline Private Notes.
 */
export function OfflineSyncManager() {
  const { user, loading } = useAuth();
  const { isOnline } = useNetworkStatus();
  const { addToast } = useToastContext();
  const syncingRef = useRef(false);

  const effectiveUserId = user?.id ?? (isMockMode ? mockProfile.id : undefined);

  useEffect(() => {
    if (loading || !effectiveUserId || !isOnline || syncingRef.current) {
      return;
    }

    let cancelled = false;
    syncingRef.current = true;

    Promise.all([
      syncPendingThemeToSupabase(effectiveUserId),
      syncOfflinePrivateNotes(effectiveUserId),
    ])
      .then(([, notesResult]) => {
        if (!cancelled && notesResult.syncedCount > 0) {
          addToast(
            'success',
            `Synced ${notesResult.syncedCount} offline note${notesResult.syncedCount === 1 ? '' : 's'}`,
            'Your offline private notes are now saved to your account.',
          );
        }
      })
      .finally(() => {
        syncingRef.current = false;
      });

    return () => {
      cancelled = true;
    };
  }, [loading, effectiveUserId, isOnline, addToast]);

  return null;
}
