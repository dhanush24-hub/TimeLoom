import type { Category } from '@/types';
import { uid } from '@/lib/time';

export function defaultCategories(): Category[] {
  return [
    { id: uid(), name: 'Work', color: '#3b82f6' },
    { id: uid(), name: 'Study', color: '#10b981' },
    { id: uid(), name: 'Exercise', color: '#f59e0b' },
    { id: uid(), name: 'Break', color: '#ec4899' },
  ];
}
