import * as T from 'three';

type Vec = [number, number];
type Quad = [number, number, number, number];
type Catalog<T> = Record<string, T>;
type Page = { file: string; size: Vec; ppu: number; key?: string };
type Sprite = { page: string; rect: Quad; source: Vec; trim: Vec; pivot: Vec; insets?: Quad };
type Local = { at: Vec; turn?: number; scale?: Vec; visible?: boolean };
type Skin = Record<'tendon' | 'capA' | 'centre' | 'capB' | 'glint', string>;
type Flex = { visible: boolean; ready: boolean; work: number; pulse: number; girth: number };
type Muscle = Flex & { parent: string; from: string; to: string; skin: string; order: number };
type Sample = { nodes: Catalog<Partial<Local>>; muscles: Catalog<Partial<Flex>>; expected: Catalog<Vec> };

/** Layered cut-outs. Only sprite measurements are in pixels. The scene owns motion and input. */
export interface Mount {
  version: 1;
  scene: number;
  kind: 'layout' | 'proof' | 'scene';
  look: string;
  board: Vec;
  pages: Catalog<Page>;
  sprites: Catalog<Sprite>;
  nodes: Catalog<Local & { parent: string | null; sprite: string | null; order: number }>;
  skins: Catalog<Skin>;
  muscles: Catalog<Muscle>;
  samples: Catalog<Sample>;
}

function get<T>(map: Catalog<T>, id: string) {
  if (!Object.hasOwn(map, id)) throw new Error('Unknown mount key ' + id);
  return map[id];
}

function cut(sprite: Sprite, page: Page) {
  const { rect: [x, y, w, h], trim: [tx, ty], source: [sw, sh], pivot: [px, py] } = sprite;
  const { size: [W, H], ppu } = page;
  if (!(ppu > 0 && w > 0 && h > 0 && Math.min(x, y, tx, ty) >= 0 &&
    x + w <= W && y + h <= H && tx + w <= sw && ty + h <= sh))
    throw new Error('Invalid sprite bounds on ' + page.file);
  return {
    width: w / ppu, height: h / ppu, x: (tx + w / 2 - px) / ppu, y: -(ty + h / 2 - py) / ppu,
    left: x / W, top: 1 - y / H, du: w / W, dv: h / H,
  };
}
type Cut = ReturnType<typeof cut>;

function plane(c: Cut) {
  const g = new T.PlaneGeometry(c.width, c.height);
  g.translate(c.x, c.y, 0);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, c.left + c.du * uv.getX(i), c.top - c.dv * (1 - uv.getY(i)));
  return g;
}

// Board coordinates have clockwise turns and +Y down. The Three scene has +Y up.
function local(group: T.Group, { at, turn = 0, scale = [1, 1], visible = true }: Local) {
  if (!scale[0] || !scale[1]) throw new Error('Singular mount transform ' + group.name);
  group.position.set(at[0], -at[1], 0);
  group.rotation.z = -turn;
  group.scale.set(scale[0], scale[1], 1);
  group.visible = visible;
}

function pivot(node: T.Group, parent: T.Group): Vec {
  const p = parent.worldToLocal(node.getWorldPosition(new T.Vector3()));
  return [p.x, -p.y];
}

export function flexGeometry(a: Vec, b: Vec, state: Flex, capA: number, capB: number, tile: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  const axisAngle = length ? Math.atan2(dy, dx) : 0;
  const { ready, girth, work, pulse } = state;
  const centre: Vec = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (!ready) {
    centre[0] += Math.abs(Math.sin(axisAngle)) * 7;
    centre[1] += 11;
  }
  const halfLength = Math.max(length * 0.396, 12);
  const radius = girth * (ready ? 1 + 0.31 * work + 0.09 * pulse : 0.53);
  const coreLength = 2 * halfLength - capA - capB;
  // Transform round-off at a whole-tile boundary must not add a sliver.
  const tileCount = Math.max(1, Math.ceil(coreLength / tile - 1e-10));
  const lastTileFraction = Math.min(1, (coreLength - (tileCount - 1) * tile) / tile);
  const along = (x: number): Vec =>
    [centre[0] + x * Math.cos(axisAngle), centre[1] + x * Math.sin(axisAngle)];
  return { length, axisAngle, centre, halfLength, radius, coreLength, tileCount, lastTileFraction,
    capStart: along(-halfLength), capEnd: along(halfLength) };
}
type Shape = ReturnType<typeof flexGeometry>;

// Duplicate the two seam vertices so the next tile starts at its own left UV.
// A partial tile still uses its native pixels per unit. Only the normal stretches.
const steps = 8;
function strip(capacity: number) {
  const g = new T.BufferGeometry();
  const vertices = capacity * (steps + 1) * 2;
  for (const [name, size] of [['position', 3], ['uv', 2]] as const)
    g.setAttribute(name, new T.BufferAttribute(new Float32Array(vertices * size), size).setUsage(T.DynamicDrawUsage));
  const indices: number[] = [];
  for (let tile = 0; tile < capacity; tile++) for (let j = 0; j < steps; j++) {
    const k = (tile * (steps + 1) + j) * 2;
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  g.setIndex(indices);
  return g;
}

function height(s: Shape, x: number) {
  return s.radius * (1 - 0.4 * (x / s.halfLength) ** 2);
}

function stretch(core: T.Mesh, c: Cut, s: Shape, start: number) {
  if (core.geometry.getIndex()!.count < s.tileCount * steps * 6) {
    core.geometry.dispose();
    core.geometry = strip(2 * s.tileCount);
  }
  const p = core.geometry.getAttribute('position'), uv = core.geometry.getAttribute('uv');
  let k = 0;
  for (let i = 0; i < s.tileCount; i++) {
    const left = start + c.width * i;
    const right = left + c.width * (i === s.tileCount - 1 ? s.lastTileFraction : 1);
    const middle = left < 0 && right > 0 ? 0 : (left + right) / 2;
    for (let j = 0; j <= steps; j++) {
      const f = j * 2 / steps;
      const x = f <= 1 ? left + (middle - left) * f : middle + (right - middle) * (f - 1);
      const r = height(s, x), u = c.left + c.du * (x - left) / c.width;
      p.setXYZ(k, x, r, 0);
      p.setXYZ(k + 1, x, -r, 0);
      uv.setXY(k, u, c.top);
      uv.setXY(k + 1, u, c.top - c.dv);
      k += 2;
    }
  }
  p.needsUpdate = uv.needsUpdate = true;
  core.geometry.setDrawRange(0, s.tileCount * steps * 6);
}

type Paint = { cut: Cut; material: T.MeshBasicMaterial; geometry: T.PlaneGeometry };
function muscle(parent: T.Group, bind: Muscle, skin: Skin, paint: (id: string) => Paint, node: (id: string) => T.Group) {
  const root = new T.Group(), belly = new T.Group();
  parent.add(root);
  root.add(belly);
  const state = { ...bind };
  const a = paint(skin.capA), b = paint(skin.capB), centre = paint(skin.centre);
  const tendon = paint(skin.tendon), glint = paint(skin.glint);
  if (a.cut.width + b.cut.width > 22) throw new Error('Caps leave no room at minimum flex');
  const capA = new T.Mesh(a.geometry, a.material), capB = new T.Mesh(b.geometry, b.material);
  const highlight = new T.Mesh(glint.geometry, glint.material);
  const core = new T.Mesh(strip(1), centre.material);
  let lastHalf = 0, lastRadius = 0;
  core.frustumCulled = false;
  belly.add(core, capA, capB, highlight);
  const tails = [0, 1].map(() => new T.Mesh(tendon.geometry, tendon.material));
  root.add(...tails);

  function update() {
    // A detached tip can leave its socket mid-take. Read both live pivots each frame.
    const from = pivot(node(state.from), parent), to = pivot(node(state.to), parent);
    const s = flexGeometry(from, to, state, a.cut.width, b.cut.width, centre.cut.width);
    const { halfLength: h, centre: [cx, cy] } = s;
    root.visible = state.visible && s.length > 1e-6;
    if (!root.visible) return s;
    tails.forEach((tail, i) => {
      const [x, y] = i ? to : from, length = Math.hypot(cx - x, cy - y);
      tail.visible = length > 1e-6;
      tail.position.set((cx + x) / 2, -(cy + y) / 2, 0);
      tail.rotation.z = -Math.atan2(cy - y, cx - x);
      tail.scale.x = (length + 6) / tendon.cut.width;
      tail.renderOrder = state.order;
    });
    belly.position.set(cx, -cy, 0);
    belly.rotation.z = -s.axisAngle;
    const left = -h + a.cut.width, right = h - b.cut.width;
    // A bow, drop or pan can move the entire rig without changing this mesh.
    if (Math.abs(h - lastHalf) > 1e-7 || Math.abs(s.radius - lastRadius) > 1e-7) {
      stretch(core, centre.cut, s, left);
      lastHalf = h;
      lastRadius = s.radius;
    }
    core.renderOrder = state.order + 1;
    capA.position.x = -h;
    capB.position.x = h;
    capA.scale.y = 2 * height(s, left) / a.cut.height;
    capB.scale.y = 2 * height(s, right) / b.cut.height;
    capA.renderOrder = capB.renderOrder = state.order + 2;
    highlight.visible = state.ready;
    highlight.position.set(-3, s.radius * 0.4, 0);
    highlight.scale.x = Math.min(1, 1.38 * h / glint.cut.width);
    highlight.renderOrder = state.order + 3;
    return s;
  }
  return { state, root, core, shape: update(), update };
}

type LoadPage = (page: Page) => Promise<T.Texture<{ width: number; height: number }>>;

/** The rig owns the page textures supplied by loadPage. Layouts need no images. */
export async function createRig(m: Mount, loadPage?: LoadPage) {
  if (m.version !== 1 || !['layout', 'proof', 'scene'].includes(m.kind)) throw new Error('Unknown mount format');
  const layout = m.kind === 'layout';
  const root = new T.Group();
  const materials = new Map<string, T.MeshBasicMaterial>();
  const paints = new Map<string, Paint>();
  const nodes = new Map<string, T.Group>();
  const faces = new Map<string, T.Mesh>();
  const muscles = new Map<string, ReturnType<typeof muscle>>();
  function find<V>(items: Map<string, V>, id: string) {
    if (!items.has(id)) throw new Error('Unknown mount key ' + id);
    return items.get(id)!;
  }
  const node = (id: string) => find(nodes, id);
  const face = (id: string) => find(faces, id);
  const flex = (id: string) => find(muscles, id);
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    for (const f of muscles.values()) f.core.geometry.dispose();
    for (const p of paints.values()) p.geometry.dispose();
    for (const mat of materials.values()) {
      mat.map?.dispose();
      mat.dispose();
    }
  }
  function update() {
    for (const f of muscles.values()) f.shape = f.update();
  }
  function pose(name?: string) {
    const sample = name === undefined ? undefined : get(m.samples, name);
    if (sample) {
      for (const id of Object.keys(sample.nodes)) node(id);
      for (const id of Object.keys(sample.muscles)) flex(id);
    }
    for (const [id, n] of Object.entries(m.nodes)) {
      const edit = sample && Object.hasOwn(sample.nodes, id) ? sample.nodes[id] : undefined;
      local(node(id), { ...n, ...edit });
      if (n.sprite) face(id).renderOrder = n.order;
    }
    for (const [id, f] of muscles) {
      const edit = sample && Object.hasOwn(sample.muscles, id) ? sample.muscles[id] : undefined;
      Object.assign(f.state, m.muscles[id], edit);
    }
    update();
  }

  try {
    for (const [id, page] of Object.entries(m.pages)) {
      if (!/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(webp|png)$/.test(page.file) ||
        !Number.isFinite(page.ppu) || page.ppu <= 0 || !page.size.every(n => Number.isInteger(n) && n > 0))
        throw new Error('Invalid atlas page ' + id);
      materials.set(id, new T.MeshBasicMaterial({
        transparent: true, depthWrite: false, toneMapped: false, wireframe: layout,
      }));
    }
    for (const [id, sprite] of Object.entries(m.sprites)) {
      const c = cut(sprite, get(m.pages, sprite.page));
      paints.set(id, { cut: c, material: find(materials, sprite.page), geometry: plane(c) });
    }
    const paint = (id: string) => find(paints, id);
    // A node's parent may appear later in the file. Only paint carries a global draw order.
    const visiting = new Set<string>();
    function attach(id: string): T.Group {
      if (nodes.has(id)) return node(id);
      if (visiting.has(id)) throw new Error('Mount cycle at ' + id);
      visiting.add(id);
      const n = get(m.nodes, id);
      const parent = n.parent === null ? root : attach(n.parent);
      const g = new T.Group();
      g.name = id;
      local(g, n);
      parent.add(g);
      nodes.set(id, g);
      if (n.sprite !== null) {
        const p = paint(n.sprite);
        const mesh = new T.Mesh(p.geometry, p.material);
        mesh.renderOrder = n.order;
        g.add(mesh);
        faces.set(id, mesh);
      }
      visiting.delete(id);
      return g;
    }
    for (const id of Object.keys(m.nodes)) attach(id);
    for (const skin of Object.values(m.skins)) for (const id of Object.values(skin)) paint(id);
    for (const [id, f] of Object.entries(m.muscles)) {
      if (f.from === f.to) throw new Error('Identical anchor names on ' + id);
      node(f.from);
      node(f.to);
      const part = muscle(node(f.parent), f, get(m.skins, f.skin), paint, node);
      part.root.name = id;
      muscles.set(id, part);
    }
    if (!layout) {
      if (!loadPage) throw new Error('Missing atlas loader');
      // Wait for late successes too, so a failed page cannot strand its neighbours.
      const results = await Promise.allSettled(Object.entries(m.pages).map(async ([id, page]) => {
        const texture = await loadPage(page);
        find(materials, id).map = texture;
        if (texture.image.width !== page.size[0] || texture.image.height !== page.size[1])
          throw new Error('Atlas size mismatch on ' + page.file);
        texture.colorSpace = T.SRGBColorSpace;
        texture.flipY = true;
        texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping;
        texture.minFilter = texture.magFilter = T.LinearFilter;
        texture.generateMipmaps = false;
        texture.needsUpdate = true;
      }));
      for (const result of results) if (result.status === 'rejected') throw result.reason;
    }
    return { root, node, face, flex, pose, update, dispose };
  } catch (err) {
    dispose();
    throw err;
  }
}

export type Rig = Awaited<ReturnType<typeof createRig>>;

/** Attach root once. Drive node(id) and flex(id).state, then update() before rendering.
 * pose(name) is for comparing art samples only. pose() restores the authored bind. */
export async function loadRig(source: string | URL) {
  const url = new URL(source, globalThis.document?.baseURI);
  const response = await fetch(url);
  if (!response.ok) throw new Error('Mount request failed ' + response.status);
  const mount: Mount = await response.json();
  const loader = new T.TextureLoader();
  return createRig(mount, page => loader.loadAsync(new URL(page.file, response.url || url).href));
}
