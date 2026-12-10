import { GEAR } from './config.js';
import { currentRegion, tileAt, paint, logMessage } from './world.js';

export function changePass(state) {
  const used = state.usedEdges.length ? state.usedEdges : ['2-5'];
  const edge = used.find((entry) => entry === '2-5') ?? used[Math.floor(used.length / 2)];
  state.world.sealedEdge = edge;
  for (const region of state.world.regions) {
    region.changed = true;
    for (const gate of region.gates) {
      if (gate.edge !== edge) continue;
      gate.blocked = true;
      paint(region, gate.x, gate.y, 'X');
    }
    if (region.id === state.world.floodRegion) {
      for (let row = 10; row <= 21; row++) {
        for (let column = 9; column <= 37; column++) {
          if ((row + column * 2) % 9 < 7 && !['#', '+', 'X'].includes(tileAt(region, column, row))) {
            paint(region, column, row, ';');
          }
        }
      }
    }
    if (region.id === state.world.fogRegion) {
      for (let row = 5; row <= 20; row++) {
        for (let column = 28; column <= 38; column++) {
          if (tileAt(region, column, row) !== '#') paint(region, column, row, '~');
        }
      }
    }
    for (const enemy of region.enemies) {
      if (enemy.glyph === 'A') continue;
      if (enemy.hp <= 0 && enemy.glyph !== 'w') continue;
      if (enemy.hp <= 0) enemy.hp = enemy.maxHp;
      enemy.hp += 2;
      enemy.maxHp += 2;
      enemy.damage += 1;
      enemy.alert = true;
    }
  }
  state.phase = 'RETURN';
  state.banner = 'RETURN — THE PASS HAS CHANGED';
  logMessage(state, `X AVALANCHE: gate ${edge} sealed. Take another route.`, 'danger');
  logMessage(state, '; FLOOD: Splitwater. ~ FOG: Cairn of Crows.', 'danger');
  logMessage(state, 'STORM: wind >> doubles; enemies return stronger.', 'danger');
  logMessage(state, `QUEST DONE: +${state.quest.respite} HP. HOME: R1, exit <.`, 'gold');
}

export function completeQuest(state) {
  if (state.quest.done) return;
  state.quest.done = true;
  state.quest.respite = Math.min(12, state.player.maxHp - state.player.hp);
  state.player.hp += state.quest.respite;
  state.player.stamina = state.player.maxStamina;
  logMessage(state, `${state.quest.title} — DONE. The mountain answers.`, 'gold');
  changePass(state);
}

export function concludeRun(state, outcome, cause = '') {
  if (state.status !== 'playing') return;
  state.status = outcome;
  state.cause = cause;
  state.player.hp = Math.max(0, state.player.hp);
  const score = Math.max(0, state.visited.length * 100 + (state.quest.done ? 650 : 0)
    + (outcome === 'victory' ? 900 : 0) + state.player.hp * 12 - state.turn * 2);
  state.outcome = { score, rank: outcome === 'victory' ? (state.player.hp >= 18 && state.turn < 450 ? 'S' : 'A') : 'FALLEN' };
  logMessage(state, outcome === 'victory' ? 'PASS CROSSED. You brought more than a story home.' : `RUN ENDED: ${cause}. One life, one mountain.`, outcome === 'victory' ? 'gold' : 'danger');
}

export function checkQuest(state, action = 'move') {
  const quest = state.quest;
  const player = state.player;
  if (state.status !== 'playing') return;
  if (!quest.done && player.region === quest.region) {
    const distance = Math.abs(player.x - quest.x) + Math.abs(player.y - quest.y);
    if (quest.type === 'relic' && distance === 0) completeQuest(state);
    if (quest.type === 'beast') {
      const alpha = currentRegion(state).enemies.find((enemy) => enemy.id === 'quest-alpha');
      if (alpha && alpha.hp <= 0) completeQuest(state);
    }
    if (quest.type === 'curse' && distance <= 1) {
      if (player.gear.includes('lantern')) completeQuest(state);
      else if (action === 'wait' || action === 'pickup') {
        quest.ritual++;
        logMessage(state, `Bare-hand ritual ${quest.ritual}/3. ${GEAR.lantern.name} would break this safely.`, 'danger');
        if (quest.ritual >= 3) completeQuest(state);
      }
    }
  }
  if (quest.done && player.region === 1 && tileAt(currentRegion(state), player.x, player.y) === '<') {
    concludeRun(state, 'victory');
  }
}
