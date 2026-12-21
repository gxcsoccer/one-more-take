export type Range = [number, number];
export const travel = 316;
export const turnTravel = 400;
export const pairScale = 2.5;
export const railLength = (axis: string) => (axis === 'turn' ? turnTravel : travel);

// This is a distance on the device, independent of camera scale, zoom
// and the optics. A grab at the edge of a grip keeps its original offset.
export const radius = (unit: number) => 12 / unit;
