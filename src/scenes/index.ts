import type { Scene } from '../kit/slate';

// Numbers are for the slate. Links and save keys survive a change of running order.
export const scenes: Scene[] = [
  {
    id: 'stunt', number: '11',
    progress: async () => (await import('./11/progress')).status,
    open: () => import('./11/scene'),
  },
];
