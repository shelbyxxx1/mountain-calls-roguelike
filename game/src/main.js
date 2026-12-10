import { parseSeed, createRandom } from './random.js';
import { generateWorld, collectAt, logMessage } from './world.js';
import { playerAction, enemyTurns, environmentTurn } from './combat.js';
import { checkQuest } from './quest.js';
import { bindKeyboard } from './input.js';
import { render } from './render.js';
import { stageScene } from './shots.js';

export function createState(seed) {
  const world = generateWorld(seed);
  const state = { seed, world, quest: world.quest, random: createRandom(seed ^ 0x9e3779b9),
    player: { region: 1, x: 5, y: 13, hp: 36, maxHp: 36, stamina: 12, maxStamina: 12,
      gear: [], brace: 0, footing: 0 },
    turn: 0, phase: 'OUTBOUND', status: 'playing', cause: '', outcome: null,
    visited: [1], usedEdges: [], rockfalls: [], log: [], help: false, banner: '' };
  logMessage(state, 'The mountain calls once. Take its gift; bring yourself home.', 'gold');
  logMessage(state, 'Step east to read the ? cairn and collect c Iron Crampons.');
  logMessage(state, 'Arrows / WASD move. 1–4 make tactical choices. Shift+H opens your guide.');
  return state;
}

export function advanceTurn(state, action) {
  if (state.status !== 'playing' || state.help) return;
  state.turn++;
  playerAction(state, action);
  if (state.status !== 'playing') return;
  checkQuest(state, action.type);
  enemyTurns(state);
  environmentTurn(state);
  if (state.status === 'playing') {
    state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + (action.type === 'move' ? 1 : 0));
    collectAt(state);
  }
}

if (typeof document !== 'undefined') {
  const parameters = new URLSearchParams(location.search);
  let state = createState(parseSeed(parameters.get('seed')));
  stageScene(state, parameters.get('scene'));
  render(state);
  bindKeyboard({
    act(action) { advanceTurn(state, action); render(state); },
    help(close) { state.help = close ? false : !state.help; render(state); },
    restart(fresh) {
      const seed = fresh ? crypto.getRandomValues(new Uint32Array(1))[0] : state.seed;
      state = createState(seed);
      const url = new URL(location.href);
      url.searchParams.delete('scene');
      url.searchParams.set('seed', String(seed));
      history.replaceState(null, '', url);
      render(state);
    },
  });
}
