import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { listUserRepositories } from '../services/repositoryService';
import { getSafeErrorMessage } from '../lib/firestoreErrors';
import type { Repository } from '../types';

export function useRepositories() {
  const { user, authReady } = useAuth();
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!authReady || !user) {
      setRepositories([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listUserRepositories(user.uid);
      setRepositories(data);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Unable to load repositories.'));
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { repositories, loading, error, reload };
}
