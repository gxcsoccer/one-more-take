import { expect, it, vi } from 'vitest';
import { capturePrint } from './still';

const jpeg = 'data:image/jpeg;base64,YQ==';
const photo = (src: string) => ({ toDataURL: () => src }) as HTMLCanvasElement;

it('retries the whole photo after losing the render buffer or encoder', async () => {
  for (const failure of [
    () => {
      throw new Error('buffer');
    },
    () => photo('data:,'),
    () =>
      ({
        toDataURL() {
          throw new Error('quota');
        },
      }) as unknown as HTMLCanvasElement,
  ]) {
    const capture = vi.fn(async () => photo(jpeg)).mockImplementationOnce(async () => failure());
    expect((await capturePrint(capture)).src).toBe(jpeg);
    expect(capture).toHaveBeenCalledTimes(2);
  }
});

it('never re-exposes a good print and keeps an album-safe stand-in after two failures', async () => {
  const capture = vi.fn(async () => photo(jpeg));
  expect((await capturePrint(capture)).src).toBe(jpeg);
  expect(capture).toHaveBeenCalledTimes(1);
  capture.mockClear().mockRejectedValue(new Error('buffer'));
  const saved = await capturePrint(capture);
  expect(capture).toHaveBeenCalledTimes(2);
  expect(saved.src).toMatch(/^data:image\/jpeg;base64,\/9j\//);
  expect(saved.src.length).toBeLessThan(120000);
});
