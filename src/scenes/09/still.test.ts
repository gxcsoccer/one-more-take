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
  expect(saved.src.length).toBeLessThan(98000);
});

it('leaves the negative dark if a failed take cannot be read back', async () => {
  const capture = vi.fn().mockRejectedValue(new Error('readback'));
  const miss = await capturePrint(capture, true);
  expect(capture).toHaveBeenCalledTimes(2);
  expect(miss).toEqual({ frame: undefined, src: '' });
});
it('keeps six prints and the album wrapper below 600k even for busy backgrounds', async () => {
  const next = vi
    .fn()
    .mockReturnValueOnce(jpeg + 'a'.repeat(108000))
    .mockReturnValue(jpeg + 'a'.repeat(97900));
  const { src } = await capturePrint(async () => ({ toDataURL: next }) as unknown as HTMLCanvasElement);
  expect(next).toHaveBeenCalledTimes(2);
  expect(JSON.stringify({ run: Date.now(), takes: [src, src, src], prints: [src, src, src] }).length).toBeLessThan(
    600000
  );
});
