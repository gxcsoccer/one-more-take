import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { readObjectives } from './src/hub/worlds.ts';

// Serve the same extracts during development and from a static Pages build.
// Keep the curriculum CSV and the printable papers as the only sources.
function parentFiles(): Plugin {
  function files() {
    const data = new Map<string, string>();
    const papers: number[] = [];
    for (const n of [1, 2]) {
      const file = 'exam/paper-' + n;
      if (!existsSync('docs/' + file + '.html') || !existsSync('docs/' + file + '-answers.html')) continue;
      papers.push(n);
      for (const path of [file + '.html', file + '-answers.html']) {
        data.set(path, readFileSync('docs/' + path, 'utf8'));
      }
    }
    const objectives = readObjectives(readFileSync('docs/curriculum/P4-objectives.csv', 'utf8'));
    data.set('p4.json', JSON.stringify({ objectives, papers }));
    return data;
  }
  return {
    name: 'parent-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = req.url?.split('?')[0].slice(1);
        if (!file || !(file === 'p4.json' || file.startsWith('exam/'))) return next();
        const body = files().get(file);
        if (!body) return next();
        res.setHeader('Content-Type', (file.endsWith('json') ? 'application/json' : 'text/html') + '; charset=utf-8');
        res.end(body);
      });
    },
    generateBundle() {
      for (const [fileName, source] of files()) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}

export default defineConfig({ base: './', plugins: [parentFiles()] });
