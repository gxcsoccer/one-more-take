import type { Scene } from '../kit/slate';

// Numbers are for the slate. Links and save keys survive a change of running order.
export const scenes: Scene[] = [
  {
    id: 'bath', number: '04',
    progress: async () => (await import('./04/progress')).status,
    open: () => import('./04/scene'),
  },
  {
    id: 'stunt', number: '11',
    progress: async () => (await import('./11/progress')).status,
    open: () => import('./11/scene'),
  },
  {
    id: 'ice', number: '05',
    progress: async () => (await import('./05/progress')).status,
    open: () => import('./05/scene'),
  },
  {
    id: 'mail', number: '07',
    progress: async () => (await import('./07/progress')).status,
    open: () => import('./07/scene'),
  },
];
