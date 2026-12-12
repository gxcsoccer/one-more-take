type Files = Record<string, string>;
export type Manifest = Partial<Record<'slots' | 'props' | 'models' | 'audio', Files>>;

export const base = import.meta.env.BASE_URL;
export const manifest: Promise<Manifest> = fetch(`${base}assets/manifest.json`)
  .then(r => r.ok ? r.json() : {}).then(data => data ?? {}).catch(() => ({}));
