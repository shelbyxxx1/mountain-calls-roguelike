import { WIDTH, HEIGHT, REGION_NAMES, DIRECTIONS, GEAR, ENEMIES } from './config.js';
import { createRandom } from './random.js';

export function edgeKey(first, second) {
  return [first, second].sort((left, right) => left - right).join('-');
}

export function tileAt(region, column, row) {
  return region.tiles[row]?.[column] ?? '#';
}

export function paint(region, column, row, glyph) {
  if (column > 0 && row > 0 && column < WIDTH - 1 && row < HEIGHT - 1) {
    region.tiles[row][column] = glyph;
  }
}

function patch(region, centerX, centerY, radiusX, radiusY, glyph, random) {
  for (let row = 2; row < HEIGHT - 2; row++) {
    for (let column = 2; column < WIDTH - 2; column++) {
      const ellipse = ((column - centerX) / radiusX) ** 2 + ((row - centerY) / radiusY) ** 2;
      if (ellipse < 0.8 + random.next() * 0.35 && tileAt(region, column, row) !== '#') {
        paint(region, column, row, glyph);
      }
    }
  }
}

export function makeEnemy(glyph, column, row, id, stronger = false) {
  const kind = ENEMIES[glyph];
  return { id, glyph, x: column, y: row, hp: kind.hp + (stronger ? 2 : 0),
    maxHp: kind.hp + (stronger ? 2 : 0), damage: kind.damage + (stronger ? 1 : 0),
    alert: false, charge: null };
}

function makeRegion(id, random) {
  const region = { id, name: REGION_NAMES[id - 1], tiles: [], gates: [], items: [], enemies: [], changed: false };
  const offset = random.next() * 6;
  for (let row = 0; row < HEIGHT; row++) {
    const cells = [];
    for (let column = 0; column < WIDTH; column++) {
      const radius = ((column - 23) / 22) ** 2 + ((row - 13) / 12) ** 2;
      const edge = 0.87 + Math.sin(row * 1.2 + offset) * 0.09 + random.next() * 0.15;
      cells.push(row === 0 || row === HEIGHT - 1 || column === 0 || column === WIDTH - 1 || radius > edge ? '#' : '.');
    }
    region.tiles.push(cells);
  }
  patch(region, 10 + random.int(3), 8, 7, 5, 'T', random);
  patch(region, 32, 8, 7, 4, '=', random);
  patch(region, 12, 20, 7, 3, '0', random);
  patch(region, 34, 19, 6, 4, '~', random);
  patch(region, 21, 18, 6, 3, ',', random);
  patch(region, 20, 9, 5, 3, '^', random);
  for (let column = 1; column < WIDTH - 1; column++) {
    paint(region, column, 13, '.');
    if (column > 3 && column < WIDTH - 4) paint(region, column, 12, '.');
  }
  for (let row = 1; row < HEIGHT - 1; row++) {
    paint(region, 23, row, '.');
    paint(region, 22, row, '.');
  }
  for (let column = 17; column <= 21; column++) paint(region, column, 11, '^');
  paint(region, 20, 12, '^');
  paint(region, 19, 13, 'T');
  if (id > 1) {
    for (let row = 11; row <= 14; row++) paint(region, 30, row, '=');
  }
  if (id >= 4) {
    for (let row = 15; row < 21; row++) paint(region, 27, row, '0');
  }
  const gridColumn = (id - 1) % 3;
  const gridRow = Math.floor((id - 1) / 3);
  for (const direction of DIRECTIONS) {
    const nextColumn = gridColumn + direction.dx;
    const nextRow = gridRow + direction.dy;
    if (nextColumn < 0 || nextColumn > 2 || nextRow < 0 || nextRow > 2) continue;
    const target = nextRow * 3 + nextColumn + 1;
    const column = direction.name === 'W' ? 1 : direction.name === 'E' ? WIDTH - 2 : 23;
    const row = direction.name === 'N' ? 1 : direction.name === 'S' ? HEIGHT - 2 : 13;
    region.gates.push({ x: column, y: row, to: target, direction: direction.name, edge: edgeKey(id, target), blocked: false });
    paint(region, column, row, '+');
  }
  if (id === 1) paint(region, 2, 13, '<');
  const wolfX = 26 + random.int(3);
  region.enemies.push(makeEnemy('w', wolfX, 13, `${id}-wolf`));
  if (id > 1) region.enemies.push(makeEnemy('g', 33, 11, `${id}-goat`));
  if (id > 2) region.enemies.push(makeEnemy('W', 35, 19, `${id}-wraith`));
  for (const enemy of region.enemies) {
    if (tileAt(region, enemy.x, enemy.y) === '#') paint(region, enemy.x, enemy.y, '.');
  }
  if ([2, 4, 6, 8].includes(id)) region.items.push({ type: 'rations', glyph: '!', x: 25, y: 15 });
  return region;
}

export function generateWorld(seed) {
  const random = createRandom(seed);
  const regions = Array.from({ length: 9 }, (_, index) => makeRegion(index + 1, random));
  for (const [key, gear] of Object.entries(GEAR)) {
    const region = regions[gear.region - 1];
    paint(region, gear.x, gear.y, '.');
    region.items.push({ type: 'gear', gear: key, glyph: gear.glyph, x: gear.x, y: gear.y });
  }
  regions[0].items.push({ type: 'clue', glyph: '?', x: 6, y: 13 });
  const type = ['relic', 'curse', 'beast'][seed % 3];
  const regionId = 7 + random.int(3);
  const titles = { relic: 'RECOVER THE RELIC', curse: 'BREAK THE CURSE', beast: 'DRIVE OUT THE BEAST' };
  const glyphs = { relic: '*', curse: '&', beast: 'A' };
  const keyGear = { relic: 'rope', curse: 'lantern', beast: 'ember' }[type];
  const clue = `Region ${regionId}, ${REGION_NAMES[regionId - 1]}. ${GEAR[keyGear].name} ${type === 'relic' ? 'cross the relic’s chasm ring.' : type === 'curse' ? 'breaks the fogbound shrine.' : 'quenches the crown beast’s fire.'}`;
  const quest = { type, title: titles[type], glyph: glyphs[type], region: regionId,
    x: 38, y: 13, gear: keyGear, clue, done: false, ritual: 0 };
  const objectiveRegion = regions[regionId - 1];
  for (let row = 9; row <= 17; row++) {
    for (let column = 34; column <= 42; column++) {
      const rim = row === 9 || row === 17 || column === 34 || column === 42;
      paint(objectiveRegion, column, row, type === 'relic' && rim ? '0' : type === 'curse' ? '~' : '.');
    }
  }
  if (type === 'beast') objectiveRegion.enemies.push(makeEnemy('A', quest.x, quest.y, 'quest-alpha'));
  return { seed, regions, quest, sealedEdge: null, floodRegion: 5, fogRegion: 4 };
}

export function currentRegion(state) {
  return state.world.regions[state.player.region - 1];
}

export function logMessage(state, message, tone = 'normal') {
  state.log.push({ text: message, tone, turn: state.turn });
  if (state.log.length > 32) state.log.shift();
}

export function relocate(state, regionId, column, row) {
  state.player.region = regionId;
  state.player.x = column;
  state.player.y = row;
  if (!state.visited.includes(regionId)) state.visited.push(regionId);
}

export function collectAt(state) {
  const region = currentRegion(state);
  const { x: column, y: row } = state.player;
  for (const item of [...region.items]) {
    if (item.x !== column || item.y !== row) continue;
    if (item.type === 'clue') {
      logMessage(state, `CAIRN / TRUE CLUE: ${state.quest.clue}`, 'gold');
      continue;
    }
    if (item.type === 'gear') {
      if (!state.player.gear.includes(item.gear)) state.player.gear.push(item.gear);
      logMessage(state, `${GEAR[item.gear].name} acquired — ${GEAR[item.gear].hazard}.`, 'good');
    } else {
      const restored = Math.min(12, state.player.maxHp - state.player.hp);
      state.player.hp += restored;
      logMessage(state, `Trail rations: +${restored} HP. One less cold night.`, 'good');
    }
    region.items.splice(region.items.indexOf(item), 1);
  }
}

export function grantGear(state, key) {
  const source = state.world.regions[GEAR[key].region - 1];
  const item = source.items.find((entry) => entry.gear === key);
  if (item) {
    relocate(state, source.id, item.x, item.y);
    collectAt(state);
  }
}
