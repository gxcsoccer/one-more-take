// The scene list needs these names to read a checkpoint. Keep the
// camera, performer and simulation out of the lot.
export const organs = ['mouth', 'gullet', 'stomach', 'small', 'large'] as const;
export type Part = (typeof organs)[number];
export const order = (part: Part) => organs.indexOf(part);

export const briefs = ['gold', 'water'] as const;
export type Brief = (typeof briefs)[number];
export type Pins = Partial<Record<Brief, Part>>;
