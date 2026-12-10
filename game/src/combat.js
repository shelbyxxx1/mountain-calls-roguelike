import { DIRECTIONS, ENEMIES } from './config.js';
import { currentRegion, tileAt, collectAt, relocate, logMessage } from './world.js';
import { checkQuest, concludeRun } from './quest.js';

export function distance(first, second) {
  return Math.abs(first.x - second.x) + Math.abs(first.y - second.y);
}

export function nearestEnemy(state, range = 5) {
  return currentRegion(state).enemies.filter((enemy) => enemy.hp > 0 && distance(enemy, state.player) <= range)
    .sort((first, second) => distance(first, state.player) - distance(second, state.player) || first.id.localeCompare(second.id))[0];
}

export function strikeDamage(state, enemy) {
  let damage = state.player.stamina >= 2 ? 3 : 1;
  if (tileAt(currentRegion(state), state.player.x, state.player.y) === '^') damage += 1;
  damage += state.player.footing;
  if (enemy?.glyph === 'A' && state.player.gear.includes('ember')) damage += 3;
  return damage;
}

export function predictedHit(state, enemy, bonus = 0) {
  if (!enemy) return 0;
  let damage = enemy.damage + bonus;
  const terrain = tileAt(currentRegion(state), state.player.x, state.player.y);
  if (terrain === 'T' || terrain === '^') damage--;
  if (['A', 'W'].includes(enemy.glyph) && state.player.gear.includes('ember')) damage -= 2;
  if (state.player.brace) damage = Math.floor(damage / (state.player.gear.includes('shield') ? 3 : 2));
  return Math.max(0, damage);
}

function legalPlayerCell(state, column, row) {
  const terrain = tileAt(currentRegion(state), column, row);
  return !['#', 'X'].includes(terrain) && (terrain !== '0' || state.player.gear.includes('rope'))
    && !currentRegion(state).enemies.some((enemy) => enemy.hp > 0 && enemy.x === column && enemy.y === row);
}

export function highGroundStep(state) {
  const region = currentRegion(state);
  return DIRECTIONS.map((direction) => ({ x: state.player.x + direction.dx, y: state.player.y + direction.dy }))
    .find((spot) => tileAt(region, spot.x, spot.y) === '^' && legalPlayerCell(state, spot.x, spot.y));
}

export function encounterOptions(state) {
  const enemy = nearestEnemy(state);
  if (!enemy) return null;
  const reach = distance(enemy, state.player);
  const high = highGroundStep(state);
  const damage = strikeDamage(state, enemy);
  return { enemy, reach, options: [
    { key: '1', label: 'STRIKE', detail: reach === 1 ? `${damage} dmg · counter ${enemy.hp <= damage ? 0 : predictedHit(state, enemy)}` : 'close 1 tile · costs 2 stamina' },
    { key: '2', label: 'BRACE', detail: `${state.player.gear.includes('shield') ? 'third' : 'half'} next hit · next strike +2` },
    { key: '3', label: 'THROW STONE', detail: state.player.stamina ? '1 ranged dmg · noise draws others' : 'exhausted · recover 2 stamina' },
    { key: '4', label: 'CLIMB ^', detail: high ? '+1 strike · incoming hit −1' : 'no adjacent ^ · recover 2 stamina' },
  ] };
}

export function hurtPlayer(state, damage, cause) {
  if (state.status !== 'playing' || damage <= 0) return;
  state.player.hp -= damage;
  state.lastHit = { turn: state.turn, damage };
  logMessage(state, `${cause}: −${damage} HP.`, 'danger');
  if (state.player.hp <= 0) concludeRun(state, 'dead', cause);
}

function strike(state, enemy) {
  const damage = strikeDamage(state, enemy);
  state.player.stamina = Math.max(0, state.player.stamina - 2);
  state.player.footing = 0;
  enemy.hp -= damage;
  enemy.alert = true;
  logMessage(state, `${ENEMIES[enemy.glyph].name}: struck for ${damage}${enemy.hp <= 0 ? ' — defeated.' : ` (${enemy.hp} HP left).`}`, enemy.hp <= 0 ? 'good' : 'normal');
  checkQuest(state, 'strike');
}

function crossingDamage(state, terrain, direction) {
  const player = state.player;
  if (terrain === '=' && !player.gear.includes('crampons')) {
    hurtPlayer(state, 3, 'Ice slide — missing Iron Crampons');
    const nextX = player.x + direction.dx;
    const nextY = player.y + direction.dy;
    if (legalPlayerCell(state, nextX, nextY) && !['+', '<', '0'].includes(tileAt(currentRegion(state), nextX, nextY))) {
      player.x = nextX;
      player.y = nextY;
    }
  }
  if (terrain === '0') {
    player.stamina = Math.max(0, player.stamina - 1);
    logMessage(state, 'Rope & Pitons hold. The chasm takes stamina, not your life.', 'good');
  }
  if (terrain === ';' && !player.gear.includes('rope') && !player.gear.includes('crampons')) {
    hurtPlayer(state, 3, 'Flood current — missing Rope & Pitons or Iron Crampons');
  }
  if (terrain === ',' && state.random.next() < 0.25) {
    player.stamina = Math.max(0, player.stamina - 2);
    logMessage(state, 'Loose scree slides: −2 stamina. Trees and high ground are firmer.');
  }
}

export function movePlayer(state, deltaX, deltaY) {
  const player = state.player;
  const region = currentRegion(state);
  const column = player.x + deltaX;
  const row = player.y + deltaY;
  const terrain = tileAt(region, column, row);
  const enemy = region.enemies.find((entry) => entry.hp > 0 && entry.x === column && entry.y === row);
  if (enemy) { strike(state, enemy); return; }
  if (terrain === '#') { logMessage(state, 'Cold rock. The open trail lies elsewhere.'); return; }
  if (terrain === 'X') { logMessage(state, `AVALANCHE: gate ${state.world.sealedEdge} is sealed. Use another connection.`, 'danger'); return; }
  if (terrain === '0' && !player.gear.includes('rope')) {
    logMessage(state, 'CHASM BLOCKED — find Rope & Pitons in region 2.', 'danger');
    return;
  }
  if (terrain === '<' && !state.quest.done) {
    logMessage(state, 'The refuge will wait. Complete your one quest before returning home.', 'gold');
    return;
  }
  player.x = column;
  player.y = row;
  crossingDamage(state, terrain, { dx: deltaX, dy: deltaY });
  if (state.status !== 'playing') return;
  const gate = region.gates.find((entry) => entry.x === player.x && entry.y === player.y);
  if (gate && !gate.blocked) {
    if (!state.usedEdges.includes(gate.edge)) state.usedEdges.push(gate.edge);
    const target = state.world.regions[gate.to - 1];
    const entrance = target.gates.find((entry) => entry.to === region.id);
    const direction = DIRECTIONS.find((entry) => entry.name === entrance.direction);
    relocate(state, target.id, entrance.x - direction.dx, entrance.y - direction.dy);
    state.rockfalls = [];
    logMessage(state, `REGION ${target.id}/9 — ${target.name}${state.phase === 'RETURN' ? ' / stormbound' : ''}.`, 'gold');
  }
  collectAt(state);
  checkQuest(state, 'move');
}

export function playerAction(state, action) {
  if (action.type === 'move') { movePlayer(state, action.dx, action.dy); return; }
  const player = state.player;
  const enemy = nearestEnemy(state);
  if (action.type === 'strike' && enemy) {
    if (distance(enemy, player) === 1) strike(state, enemy);
    else {
      const deltaX = Math.sign(enemy.x - player.x);
      const deltaY = Math.sign(enemy.y - player.y);
      if (Math.abs(enemy.x - player.x) >= Math.abs(enemy.y - player.y)) movePlayer(state, deltaX, 0);
      else movePlayer(state, 0, deltaY);
      player.stamina = Math.max(0, player.stamina - 2);
      logMessage(state, 'You close the distance. A strike needs an adjacent target.');
    }
  } else if (action.type === 'brace') {
    player.brace = 1;
    player.footing = 2;
    player.stamina = Math.min(player.maxStamina, player.stamina + 2);
    logMessage(state, 'BRACED: next hit halved; next strike +2. Footing beats haste.', 'good');
  } else if (action.type === 'throw' && enemy && player.stamina > 0) {
    enemy.hp--;
    player.stamina--;
    for (const other of currentRegion(state).enemies) if (other.hp > 0 && distance(other, player) < 15) other.alert = true;
    logMessage(state, `Stone hits ${ENEMIES[enemy.glyph].name} for 1. NOISE draws the others.`, 'danger');
    checkQuest(state, 'throw');
  } else if (action.type === 'climb' && highGroundStep(state)) {
    const high = highGroundStep(state);
    player.x = high.x;
    player.y = high.y;
    player.stamina = Math.max(0, player.stamina - 2);
    logMessage(state, 'HIGH GROUND: +1 strike, −1 incoming damage. But the wind reaches you.', 'good');
    collectAt(state);
    checkQuest(state, 'move');
  } else {
    player.stamina = Math.min(player.maxStamina, player.stamina + 2);
    collectAt(state);
    checkQuest(state, action.type === 'pickup' ? 'pickup' : 'wait');
    if (player.region === 1 && distance(player, { x: 5, y: 13 }) <= 1) {
      player.hp = Math.min(player.maxHp, player.hp + 2);
      logMessage(state, 'Refuge embers restore 2 HP. The mountain will not heal you.', 'good');
    }
  }
}

function enemyCell(state, enemy, column, row) {
  const terrain = tileAt(currentRegion(state), column, row);
  return !['#', 'X', '+', '<'].includes(terrain) && (terrain !== '0' || enemy.glyph === 'W')
    && !(state.player.x === column && state.player.y === row)
    && !currentRegion(state).enemies.some((other) => other !== enemy && other.hp > 0 && other.x === column && other.y === row);
}

function enemyHit(state, enemy, charging = false) {
  let damage = predictedHit(state, enemy, charging ? 2 : 0);
  if (state.player.brace) {
    logMessage(state, `Brace catches the ${ENEMIES[enemy.glyph].name}'s blow.`, 'good');
    state.player.brace = 0;
  }
  damage = Math.max(0, damage);
  hurtPlayer(state, damage, `${ENEMIES[enemy.glyph].name}${charging ? ' charge' : ''}`);
}

export function enemyTurns(state) {
  for (const enemy of currentRegion(state).enemies) {
    if (enemy.hp <= 0 || state.status !== 'playing') continue;
    const reach = distance(enemy, state.player);
    if (enemy.charge) {
      const heading = enemy.charge;
      enemy.charge = null;
      for (let step = 0; step < 3; step++) {
        const column = enemy.x + heading.dx;
        const row = enemy.y + heading.dy;
        if (state.player.x === column && state.player.y === row) { enemyHit(state, enemy, true); break; }
        if (!enemyCell(state, enemy, column, row)) break;
        enemy.x = column;
        enemy.y = row;
      }
      continue;
    }
    if (reach === 1) { enemyHit(state, enemy); continue; }
    if (reach > (enemy.alert ? 15 : ENEMIES[enemy.glyph].notice)) continue;
    if (enemy.glyph === 'g' && reach <= 5 && (enemy.x === state.player.x || enemy.y === state.player.y)) {
      enemy.charge = { dx: Math.sign(state.player.x - enemy.x), dy: Math.sign(state.player.y - enemy.y) };
      logMessage(state, 'GOAT CHARGE > next turn. Step out of its row or BRACE!', 'danger');
      continue;
    }
    const headings = DIRECTIONS.map((heading) => ({ x: enemy.x + heading.dx, y: enemy.y + heading.dy }))
      .filter((spot) => enemyCell(state, enemy, spot.x, spot.y))
      .sort((first, second) => distance(first, state.player) - distance(second, state.player));
    if (headings[0] && distance(headings[0], state.player) < reach) {
      enemy.x = headings[0].x;
      enemy.y = headings[0].y;
    }
  }
}

export function environmentTurn(state) {
  if (state.status !== 'playing') return;
  const player = state.player;
  const terrain = tileAt(currentRegion(state), player.x, player.y);
  if (terrain === '~' && !player.gear.includes('lantern')) hurtPlayer(state, 2, 'Curse fog — missing Storm Lantern');
  if (state.status !== 'playing') return;
  for (const fall of state.rockfalls.filter((entry) => entry.due <= state.turn)) {
    if (fall.x === player.x && fall.y === player.y) hurtPlayer(state, player.gear.includes('shield') ? 2 : 6, 'Telegraphed rockfall');
    else logMessage(state, 'Stone crashes into the tile you left. The warning bought a life.');
  }
  state.rockfalls = state.rockfalls.filter((entry) => entry.due > state.turn);
  if (state.status !== 'playing') return;
  if (state.turn % 9 === 8) {
    state.rockfalls.push({ x: player.x, y: player.y, due: state.turn + 1 });
    const warning = DIRECTIONS.map((heading) => ({ x: player.x + heading.dx, y: player.y + heading.dy }))
      .find((spot) => legalPlayerCell(state, spot.x, spot.y) && !['+', '<'].includes(tileAt(currentRegion(state), spot.x, spot.y)));
    if (warning) state.rockfalls.push({ ...warning, due: state.turn + 1 });
    logMessage(state, 'ROCKFALL ! next turn. Leave your tile AND the marked tile.', 'danger');
  }
  const period = state.phase === 'RETURN' ? 4 : 6;
  if (state.turn % period === period - 1) logMessage(state, `WIND >> next turn: ${state.phase === 'RETURN' ? 'two' : 'one'} tile east. Pines T shelter you.`, 'wind');
  if (state.turn % period === 0 && terrain !== 'T' && !['<', '+'].includes(terrain)) {
    const strength = state.phase === 'RETURN' ? 2 : 1;
    let pushed = 0;
    for (let step = 0; step < strength; step++) {
      const column = player.x + 1;
      const nextTerrain = tileAt(currentRegion(state), column, player.y);
      if (!legalPlayerCell(state, column, player.y) || ['+', '<'].includes(nextTerrain)) break;
      player.x = column;
      pushed++;
      crossingDamage(state, nextTerrain, { dx: 1, dy: 0 });
    }
    if (pushed) logMessage(state, `WIND >> pushed ${pushed} tile${pushed > 1 ? 's' : ''}. Shelter in T to hold your line.`, 'wind');
    collectAt(state);
    checkQuest(state, 'move');
  }
}
