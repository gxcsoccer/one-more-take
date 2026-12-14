import type { Scene } from '../kit/slate';

// Numbers are for the slate. Links and save keys survive a change of running order.
export const scenes: Scene[] = [
  {
    id: 'monster', number: '01',
    progress: async () => (await import('./01/progress')).status,
    open: () => import('./01/scene'),
  },
  {
    id: 'blackout', number: '02',
    progress: async () => (await import('./02/progress')).status,
    open: () => import('./02/scene'),
  },
  {
    id: 'wardrobe', number: '03',
    progress: async () => (await import('./03/progress')).status,
    open: () => import('./03/scene'),
  },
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
  {
    id: 'plant', number: '09',
    progress: async () => () => null,
    open: () => import('./09/scene'),
  },
];
