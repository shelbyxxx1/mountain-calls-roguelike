import { grantGear, relocate, currentRegion, makeEnemy, paint, logMessage } from './world.js';
import { checkQuest } from './quest.js';

function finishObjective(state) {
  grantGear(state, state.quest.gear);
  relocate(state, state.quest.region, state.quest.x, state.quest.y);
  if (state.quest.type === 'beast') {
    const alpha = currentRegion(state).enemies.find((enemy) => enemy.id === 'quest-alpha');
    alpha.hp = 0;
  }
  checkQuest(state, 'wait');
}

export function stageScene(state, scene) {
  if (!['cover', 'encounter', 'return', 'end'].includes(scene)) return;
  grantGear(state, 'crampons');
  grantGear(state, 'rope');
  state.usedEdges = ['1-2', '2-3', '2-5', '4-5', '5-8', '8-9', '6-9'];
  state.log = [];
  if (scene === 'cover') {
    relocate(state, 3, 21, 13);
    state.visited = [1, 2, 3, 4, 5];
    state.turn = 64;
    state.player.hp = 30;
    state.player.stamina = 9;
    const region = currentRegion(state);
    region.enemies = [makeEnemy('w', 25, 13, 'cover-wolf'), makeEnemy('g', 33, 11, 'cover-goat'), makeEnemy('W', 35, 19, 'cover-wraith')];
    paint(region, 21, 12, '^');
    logMessage(state, 'Nine ridges connect the refuge to the crown. Every gate is a choice.');
    logMessage(state, 'Crampons hold on ice. Rope spans the black chasms.', 'good');
    logMessage(state, `Cairn confirmed: ${state.quest.clue}`, 'gold');
    logMessage(state, 'A wolf watches the trail. Climb, brace, strike — or make noise.');
  }
  if (scene === 'encounter') {
    grantGear(state, 'lantern');
    relocate(state, 4, 20, 13);
    state.visited = [1, 2, 3, 4];
    state.turn = 81;
    state.player.hp = 26;
    state.player.stamina = 8;
    const region = currentRegion(state);
    region.enemies = [makeEnemy('w', 21, 13, 'encounter-wolf'), makeEnemy('g', 26, 13, 'encounter-goat'), makeEnemy('W', 35, 19, 'encounter-wraith')];
    paint(region, 20, 12, '^');
    paint(region, 19, 13, 'T');
    paint(region, 20, 14, ',');
    logMessage(state, 'The wolf has 7 HP. A plain strike deals 3; it counters for 2.', 'danger');
    logMessage(state, 'BRACE halves a hit and banks +2 damage for your next strike.', 'good');
    logMessage(state, 'CLIMB ^ hits harder and softens its bite. THROW draws the goat.');
    logMessage(state, 'Four choices. Different wounds. Nothing moves until you decide.', 'gold');
  }
  if (scene === 'return' || scene === 'end') {
    for (const key of ['lantern', 'ember', 'shield']) grantGear(state, key);
    state.turn = scene === 'return' ? 172 : 246;
    state.visited = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    finishObjective(state);
    state.player.hp = scene === 'return' ? 23 : 24;
    state.player.stamina = 9;
    relocate(state, 5, 21, 13);
    if (scene === 'return') {
      currentRegion(state).enemies = [makeEnemy('w', 27, 13, 'return-wolf', true), makeEnemy('g', 33, 11, 'return-goat', true), makeEnemy('W', 35, 19, 'return-wraith', true)];
      state.log.pop();
      logMessage(state, 'WAY HOME: 5 > 4 > 1, then <. Use the west gate.', 'gold');
    } else {
      relocate(state, 1, 2, 13);
      checkQuest(state, 'move');
    }
  }
}
