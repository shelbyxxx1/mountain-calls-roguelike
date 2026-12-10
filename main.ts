import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const directories = ['game', 'screenshots'];
if (output === root || directories.some((directory) => {
  const source = join(root, directory);
  return output === source || output.startsWith(source + sep);
})) {
  throw new Error('The output directory must not replace the entry or sit inside its source directories.');
}
const expectedShots = ['1-cover.jpg', '2-encounter.jpg', '3-return.jpg', '4-end.jpg'];
if (JSON.stringify(readdirSync(join(root, 'screenshots')).sort()) !== JSON.stringify(expectedShots)) {
  throw new Error('Exactly the four named expedition screenshots are required.');
}
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};
const expected = buildDossier(root, caps);
if (Buffer.byteLength(expected) > 1572864) throw new Error('Dossier exceeds 1.5 MiB.');
mkdirSync(output, { recursive: true });
for (const directory of directories) {
  cpSync(join(root, directory), join(output, directory), { recursive: true, dereference: false });
}
const dossier = buildDossier(output, caps);
if (!Buffer.from(dossier).equals(Buffer.from(expected))) {
  throw new Error('Output contains stale game or screenshot files; choose a clean output directory.');
}
writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`Nine Ridges: game, 4 screenshots, and ${Buffer.byteLength(dossier)} dossier bytes written.`);
