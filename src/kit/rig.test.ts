import * as T from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRig, loadRig, type Mount } from './rig';

function mount(): Mount {
  return {
    version: 1, kind: 'layout', look: 'unselected', scene: 11, board: [1024, 768],
    pages: { art: { file: 'parts.webp', size: [512, 256], ppu: 2 } },
    sprites: {
      sleeve: { page: 'art', rect: [16, 8, 120, 64], source: [144, 96], trim: [6, 8], pivot: [140, 16] },
      cord: { page: 'art', rect: [8, 88, 64, 24], source: [64, 24], trim: [0, 0], pivot: [32, 12] },
      a: { page: 'art', rect: [8, 128, 22, 88], source: [22, 88], trim: [0, 0], pivot: [0, 44] },
      b: { page: 'art', rect: [64, 128, 22, 88], source: [22, 88], trim: [0, 0], pivot: [22, 44] },
      tile: { page: 'art', rect: [128, 128, 104, 88], source: [104, 88], trim: [0, 0], pivot: [52, 44] },
      glint: { page: 'art', rect: [256, 128, 90, 12], source: [90, 12], trim: [0, 0], pivot: [45, 6] },
    },
    nodes: {
      tip: { parent: 'hinge', at: [100, 0], sprite: 'cord', order: 80 },
      eye: { parent: 'hinge', at: [100, 0], sprite: 'cord', order: 60 },
      hinge: { parent: 'base', at: [0, 0], sprite: 'sleeve', order: 10 },
      base: { parent: null, at: [20, 32], sprite: null, order: 99, scale: [-2, 1] },
    },
    skins: { red: { tendon: 'cord', capA: 'a', centre: 'tile', capB: 'b', glint: 'glint' } },
    muscles: { pull: { parent: 'base', from: 'hinge', to: 'tip', skin: 'red', order: 40,
      ready: true, work: 0, pulse: 0, visible: true, girth: 16 } },
    samples: {
      down: { nodes: { hinge: { turn: Math.PI / 2 }, eye: { visible: false } },
        muscles: { pull: { ready: false } }, expected: { tip: [20, 132] } },
      rest: { nodes: {}, muscles: {}, expected: { tip: [-180, 32] } },
    },
  };
}
const page = () => new T.Texture({ width: 512, height: 256 });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('layered mount', () => {
  it('skips layout images and resolves forward references, trim, exterior pivots and Y-flipped UVs', async () => {
    const loader = vi.fn(async () => page());
    const r = await createRig(mount(), loader);
    expect(loader).not.toHaveBeenCalled();
    const { geometry, renderOrder } = r.face('hinge');
    expect(renderOrder).toBe(10);
    expect(r.node('base').renderOrder).toBe(0);
    const { position, uv } = geometry.attributes;
    expect([position.getX(0), position.getY(0), position.getX(3), position.getY(3)]).toEqual([-67, 4, -7, -28]);
    expect([uv.getX(0), uv.getY(0), uv.getX(3), uv.getY(3)]).toEqual([16/512, 1-8/256, 136/512, 1-72/256]);
    r.dispose();
  });

  it('starts each pose from bind values and measures endpoints within a mirrored, moving parent', async () => {
    const r = await createRig(mount());
    const f = r.flex('pull');
    r.pose('down');
    expect(r.node('eye').visible).toBe(false);
    const p = r.node('tip').getWorldPosition(new T.Vector3());
    expect(p.x).toBeCloseTo(20);
    expect(-p.y).toBeCloseTo(132);
    expect(f.shape.centre[0]).toBeCloseTo(7);
    expect(f.shape.centre[1]).toBeCloseTo(61);
    expect(f.shape.radius).toBeCloseTo(16 * 0.53);
    expect(f.core.parent!.children[3].visible).toBe(false);
    r.pose('rest');
    expect(r.node('eye').visible).toBe(true);
    expect(r.node('tip').getWorldPosition(p).toArray()).toEqual([-180, -32, 0]);
    expect(f.shape.centre[0]).toBeCloseTo(50);
    expect(f.shape.centre[1]).toBeCloseTo(0);
    expect(f.shape.radius).toBe(16);
    r.root.rotation.z = 0.73;
    r.root.position.set(7, -80, 1);
    r.node('tip').position.x = 64;
    f.state.order = 1000;
    r.face('tip').renderOrder = 1005;
    r.update();
    expect(f.shape.length).toBeCloseTo(64);
    expect(f.shape.centre[0]).toBeCloseTo(32);
    expect(r.node('eye').position.x).toBe(100);
    expect(f.core.parent!.children.map(c => c.renderOrder)).toEqual([1001, 1002, 1002, 1003]);
    r.pose();
    expect(f.core.renderOrder).toBe(41);
    expect(r.face('tip').renderOrder).toBe(80);
    r.dispose();
  });

  it('crops each residual tile, keeps cap tips, joins the seams and reuses the buffer through contraction', async () => {
    const r = await createRig(mount());
    const f = r.flex('pull'), g = f.core.geometry;
    const { position, uv } = g.attributes;
    expect(f.shape.tileCount).toBe(2);
    expect(f.shape.lastTileFraction).toBeCloseTo(5.2 / 52);
    const [, capA, capB, glint] = f.core.parent!.children as T.Mesh[];
    expect([capA.scale.x, capB.scale.x, glint.scale.y]).toEqual([1, 1, 1]);
    const last = Math.max(...g.index!.array.slice(0, g.drawRange.count));
    expect(position.getX(0)).toBeCloseTo(-28.6);
    expect(position.getX(last)).toBeCloseTo(28.6);
    expect(position.getY(0)).toBeCloseTo(capA.scale.y * 22);
    expect(-position.getY(last)).toBeCloseTo(capB.scale.y * 22);
    expect(uv.getX(last)).toBeCloseTo((128 + 10.4) / 512);
    expect(uv.getX((last + 1) / 2 - 1)).toBeCloseTo(232 / 512);
    expect(uv.getX((last + 1) / 2)).toBeCloseTo(128 / 512);
    r.node('tip').position.x = 29;
    Object.assign(f.state, { pulse: 1, work: 1 });
    r.update();
    expect(f.core.geometry).toBe(g);
    expect(f.shape.halfLength).toBe(12);
    expect(f.shape.coreLength).toBe(2);
    expect(f.shape.radius).toBeCloseTo(22.4);
    expect(glint.scale.y).toBe(1);
    r.node('tip').position.x = 0;
    r.update();
    expect(f.root.visible).toBe(false);
    expect(Math.hypot(...f.shape.centre)).toBeCloseTo(0);
    r.node('tip').position.x = 264;
    r.update();
    expect(f.root.visible).toBe(true);
    expect(f.core.geometry).toBe(g);
    const release = vi.spyOn(g, 'dispose');
    r.node('tip').position.x = 400;
    r.update();
    expect(f.core.geometry).not.toBe(g);
    expect(release).toHaveBeenCalledTimes(1);
    r.dispose();
  });

  it('keeps centre tiles at native scale across pages and skips uploads during an external bow', async () => {
    const m = mount();
    m.kind = 'proof';
    m.look = 'A';
    m.pages.fibre = { file: 'tile.png', size: [256, 128], ppu: 1 };
    m.sprites.tile = { page: 'fibre', rect: [8, 8, 52, 44], source: [52, 44], trim: [0, 0], pivot: [26, 22] };
    m.nodes.tip.at[0] = (2 * 52 + 22) / 0.792;
    const loader = vi.fn(async ({ size: [width, height] }: Mount['pages'][string]) => new T.Texture({ width, height }));
    const r = await createRig(m, loader);
    expect(loader).toHaveBeenCalledTimes(2);
    const f = r.flex('pull');
    const p = f.core.geometry.getAttribute('position') as T.BufferAttribute;
    const version = p.version;
    r.root.rotation.set(0.57, 0, -0.12);
    r.root.position.set(500, -416, 32);
    r.update();
    expect(f.shape.tileCount).toBe(2);
    expect(f.shape.lastTileFraction).toBeCloseTo(1);
    expect(p.version).toBe(version);
    expect(f.core.material).not.toBe(r.face('hinge').material);
    expect(f.core.geometry.getAttribute('uv').getX(0)).toBeCloseTo(8 / 256);
    r.dispose();
  });

  it('resolves adjacent atlas files after redirects and releases shared paint just once', async () => {
    const m = mount();
    m.kind = 'proof';
    m.look = 'B';
    const url = 'https://example.test/sets/a/proof.json';
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, url, json: async () => m })));
    const texture = new T.Texture({ width: 512, height: 256 } as HTMLImageElement);
    const fetchTexture = vi.spyOn(T.TextureLoader.prototype, 'loadAsync').mockResolvedValue(texture);
    const r = await loadRig('https://example.test/sets/proof.json');
    expect(fetchTexture).toHaveBeenCalledExactlyOnceWith('https://example.test/sets/a/parts.webp');
    expect(texture.colorSpace).toBe(T.SRGBColorSpace);
    expect(texture.generateMipmaps).toBe(false);
    const mat = r.face('hinge').material as T.MeshBasicMaterial;
    expect(r.flex('pull').core.material).toBe(mat);
    expect(mat.map).toBe(texture);
    expect(mat.transparent && !mat.depthWrite && !mat.toneMapped).toBe(true);
    const release = [texture, mat, r.face('eye').geometry, r.flex('pull').core.geometry].map(x => vi.spyOn(x, 'dispose'));
    new T.Group().add(r.root);
    r.dispose();
    r.dispose();
    expect(r.root.parent).toBeNull();
    for (const spy of release) expect(spy).toHaveBeenCalledTimes(1);
  });

  it('cleans up late arrivals if one atlas is missing or the wrong size', async () => {
    const m = mount();
    m.kind = 'scene';
    m.look = 'C';
    m.pages.missing = { file: 'lost.png', size: [1, 1], ppu: 1 };
    const texture = page();
    const spy = vi.spyOn(texture, 'dispose');
    await expect(createRig(m, async p => {
      if (p.file === 'lost.png') throw new Error('missing');
      await Promise.resolve();
      return texture;
    })).rejects.toThrow('missing');
    expect(spy).toHaveBeenCalledTimes(1);
    delete m.pages.missing;
    m.pages.art.size[0]++;
    await expect(createRig(m, async () => texture)).rejects.toThrow('size mismatch');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('reports failed mount responses and rejects non-adjacent atlas paths before downloading', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
    await expect(loadRig('https://example.test/missing.json')).rejects.toThrow('404');
    const m = mount();
    m.kind = 'proof';
    m.look = 'C';
    m.pages.art.file = '../outside.png';
    const loader = vi.fn(async () => page());
    await expect(createRig(m, loader)).rejects.toThrow('atlas page');
    expect(loader).not.toHaveBeenCalled();
  });

  it('rejects broken trees, unresolved attachments, bad cuts and oversize caps before fetching', async () => {
    const m = mount();
    m.nodes.base.parent = 'hinge';
    await expect(createRig(m)).rejects.toThrow('cycle');
    m.nodes.base.parent = null;
    m.muscles.pull.to = 'Tip';
    await expect(createRig(m)).rejects.toThrow('Tip');
    m.muscles.pull.to = 'tip';
    m.sprites.tile.trim[0]++;
    await expect(createRig(m)).rejects.toThrow('bounds');
    m.sprites.tile.trim[0]--;
    m.skins.red.capB = 'tile';
    await expect(createRig(m)).rejects.toThrow('Caps');
  });
});
