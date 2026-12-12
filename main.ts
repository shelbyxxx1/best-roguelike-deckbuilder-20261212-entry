import { cpSync, mkdirSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repository = realpathSync(dirname(fileURLToPath(import.meta.url)));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

mkdirSync(destination, { recursive: true });
const output = realpathSync(destination);
const protectedDirectories = ['game', 'screenshots', 'vendor', '.git', '.makefun'].map(name => join(repository, name));
if (repository === output || repository.startsWith(output + sep) || protectedDirectories.some(directory => output === directory || output.startsWith(directory + sep))) {
  throw new Error('The output directory must not overwrite the repository or its source artifacts.');
}

for (const entry of readdirSync(output)) {
  rmSync(join(output, entry), { recursive: true, force: true });
}
for (const name of ['game', 'screenshots']) {
  cpSync(join(repository, name), join(output, name), { recursive: true });
}
writeFileSync(join(output, 'dossier.json'), buildDossier(output, { text_max_bytes: 163840 }));
