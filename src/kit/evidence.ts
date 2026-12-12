/**
 * Learning-evidence log, kept on the device only. Each entry names the
 * curriculum rows it speaks to (ids from docs/curriculum/P4-objectives.csv)
 * and what the child actually did. A level pass alone is never evidence.
 */
export type EvidenceKind = 'take' | 'got-shot' | 'quiz';

export interface Evidence {
  at: string;
  level: string;
  run: number;
  shot: string;
  kind: EvidenceKind;
  objectives: string[];
  data?: Record<string, number | string | boolean>;
}
