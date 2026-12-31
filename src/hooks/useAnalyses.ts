import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { listUserAnalysisJobs, listUserAnalysisReports } from '../services/analysisService';
import { getSafeErrorMessage } from '../lib/firestoreErrors';
import type { AnalysisJob, AnalysisReport } from '../types';

export function useAnalyses() {
  const { user, authReady } = useAuth();
  const [jobs, setJobs] = useState<AnalysisJob[]>([]);
  const [reports, setReports] = useState<AnalysisReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!authReady || !user) {
      setJobs([]);
      setReports([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [jobsData, reportsData] = await Promise.all([
        listUserAnalysisJobs(user.uid),
        listUserAnalysisReports(user.uid),
      ]);
      setJobs(jobsData);
      setReports(reportsData);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Unable to load analysis records.'));
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { jobs, reports, loading, error, reload };
}
