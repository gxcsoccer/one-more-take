// Only worlds with a playable route belong on the trail.
export const worlds = [
  { id: 'grow', zh: '植物', en: 'Grow', count: 6, version: 1 },
  { id: 'light', zh: '光', en: 'Light', count: 8, version: 2 },
  { id: 'matter', zh: '物质', en: 'Matter', count: 7, version: 1 },
  { id: 'heat', zh: '热', en: 'Heat', count: 8, version: 1 },
  { id: 'body', zh: '人体', en: 'Body', count: 5, version: 1 },
] as const;
export type World = (typeof worlds)[number];

export type Lesson = { world: World['id']; from: number; to: number };
export interface Objective {
  id: string;
  text: string;
  lessons: Lesson[];
}
export interface Curriculum {
  objectives: Objective[];
  papers: number[];
}

function lesson(part: string): Lesson {
  const match = /^([a-z]+) (\d+)(?:-(\d+))?$/.exec(part);
  const world = worlds.find((w) => w.id === match?.[1]);
  const from = Number(match?.[2]),
    to = Number(match?.[3] ?? from);
  if (!world || from < 1 || to < from || to > world.count) throw new Error('Unknown level in P4 objectives: ' + part);
  return { world: world.id, from, to };
}

// This sheet uses an unquoted field for each column, with Chinese
// punctuation in the text. Reject format changes at build time.
export function readObjectives(csv: string): Objective[] {
  const rows = csv.trim().split(/\r?\n/).slice(1);
  const ids = new Set<string>();
  const result = rows.map((row) => {
    const fields = row.split(',');
    const [id, , , , text, links] = fields;
    if (fields.length !== 7 || !text || !links || !/^[A-Z]\d{2}$/.test(id) || ids.has(id))
      throw new Error('Invalid P4 objective ' + id);
    ids.add(id);
    return { id, text, lessons: links.split('、').map(lesson) };
  });
  if (result.length !== 26) throw new Error('Expected 26 P4 objectives');
  return result;
}
