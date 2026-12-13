import { board, p, type Board } from './model';
import { intake, plan, span } from './performance';
import type { SceneQuestion } from './questions';

export type Joke = 'puff' | 'bite' | 'pass' | 'chew' | 'pump' | 'tug';

function performance(b: Board, supply: number, action: number, note = '', joke?: Joke) {
  return { b, run: plan(b), supply, action, note, joke };
}

/** Demonstrations are separate models. The option index is independent
 * of the language and the shuffled letters in the reporter's notebook. */
export function experiment(question: SceneQuestion, choice: number) {
  switch (question) {
    case 'lower': {
      const b = board(2);
      b.parts[1].site = choice === 0 ? 'low' : choice === 1 ? 'high2' : choice === 2 ? 'kick' : null;
      if (choice === 2) b.beats = [['low', 'kick']];
      b.missingArm = choice === 3;
      return performance(b, 0, span, choice === 3 ? 'armBone' : 'stuckHigh');
    }
    case 'sources': {
      const b = board(4);
      b.beats = [[]];
      b.gaps = ['air', 'gut', 'stomach'];
      b.parts = b.parts.slice(0, 1);
      if (choice === 0 || choice === 1) b.parts.push({ kind: 'tube', site: 'air', fixed: true, rack: p(0, 0) });
      if (choice >= 0) b.parts.push({ kind: 'tube', site: choice % 2 ? 'stomach' : 'gut', fixed: true, rack: p(0, 0) });
      return performance(b, intake, 0, ['', 'sourceFood', 'sourceO2', 'sourceBoth'][choice]);
    }
    case 'journey': {
      const b = board(4);
      if (!choice) {
        b.parts[2].site = 'leg';
        b.parts[3].site = 'legBack';
        return performance(b, intake, span);
      }
      const at = board(0);
      at.beats = [[]];
      at.parts[0].site = 'kick';
      if (choice === 1) return performance(at, 0, 2.6, 'failedAir', 'puff');
      if (choice === 2) return performance(at, 0, 2.6, 'failedGut', 'bite');
      return performance(at, 0, 2.6, 'failedBone', 'pass');
    }
    case 'systems': {
      const b = board(1);
      b.beats = [[]];
      b.parts[0].site = 'high';
      if (choice === 1) return performance(b, 0, 2.8, 'failedChew', 'chew');
      if (choice === 2) return performance(b, 0, 2.8, 'failedPump', 'pump');
      if (choice === 3) return performance(b, 0, 2.8, 'failedPull', 'tug');
      return performance(b, 0, 3.4);
    }
  }
}
