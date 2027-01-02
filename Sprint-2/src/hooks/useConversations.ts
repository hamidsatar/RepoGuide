import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { listUserConversations } from '../services/conversationService';
import { getSafeErrorMessage } from '../lib/firestoreErrors';
import type { Conversation } from '../types';

export function useConversations() {
  const { user, authReady } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!authReady || !user) {
      setConversations([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listUserConversations(user.uid);
      setConversations(data);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Unable to load conversations.'));
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { conversations, loading, error, reload };
}
