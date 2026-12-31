import { Timestamp } from 'firebase/firestore';
import type { DateFilterOption } from '../types';

export function matchesDateFilter(
  timestamp: Timestamp | Date | null | undefined,
  filter: DateFilterOption
): boolean {
  if (filter === 'all') return true;
  if (!timestamp) return false;
  const date = timestamp instanceof Timestamp ? timestamp.toDate() : timestamp;
  const now = Date.now();
  const days = filter === '7d' ? 7 : filter === '30d' ? 30 : 90;
  return now - date.getTime() <= days * 24 * 60 * 60 * 1000;
}

export function getTimestampMillis(ts?: Timestamp | null): number {
  if (!ts) return 0;
  return ts.toMillis();
}
