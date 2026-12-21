import { expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import { card } from '../../kit/hud';
import { openShoot } from './press';
import { book, fresh, replay } from './progress';
import { previousDay } from './test-plant';

vi.mock('../../kit/hud', () => ({
  card: vi.fn(() => ({ querySelector: () => ({}) })),
  closeCard: vi.fn(),
  confirmRestart: vi.fn(),
}));

it('opens the current shoot after Play again, even with a wrapped film in the log', () => {
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', { documentElement: {} });
  const wrapped = { ...fresh(210), done: 3, plant: previousDay() };
  wrapped.stats.shots = 1;
  wrapped.stats.asked = 3;
  const next = replay(wrapped, 212);
  try {
    for (const language of ['en', 'zh'] as const) {
      setLang(language);
      for (const [film, label] of [
        [wrapped, language === 'en' ? 'See my last shoot' : '看上次的拍摄记录'],
        [next, language === 'en' ? 'Continue filming' : '接着拍'],
      ] as const) {
        book.write(film);
        openShoot(() => {});
        expect(vi.mocked(card).mock.lastCall![0]).toContain('id="go">' + label + '</button>');
      }
    }
  } finally {
    setLang('en');
    vi.unstubAllGlobals();
  }
});
