import { WIDTH, HEIGHT, PALETTE, TERRAINS, GEAR, ENEMIES, CREDITS } from './config.js';
import { currentRegion, tileAt } from './world.js';
import { encounterOptions } from './combat.js';

const escapeText = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const element = (id) => document.getElementById(id);

function drawMap(state) {
  const region = currentRegion(state);
  const enemies = new Map(region.enemies.filter((enemy) => enemy.hp > 0).map((enemy) => [`${enemy.x},${enemy.y}`, enemy]));
  const items = new Map(region.items.map((item) => [`${item.x},${item.y}`, item]));
  const rows = [];
  for (let row = 0; row < HEIGHT; row++) {
    const cells = [];
    for (let column = 0; column < WIDTH; column++) {
      let glyph = tileAt(region, column, row);
      let style = TERRAINS[glyph]?.color ?? 'floor';
      let title = TERRAINS[glyph]?.name ?? 'trail';
      const classes = ['cell', style];
      const item = items.get(`${column},${row}`);
      const enemy = enemies.get(`${column},${row}`);
      if (item) {
        glyph = item.glyph;
        style = 'gear';
        title = item.gear ? GEAR[item.gear].name : item.type === 'clue' ? 'True-clue cairn' : 'Trail rations';
        classes.push('gear');
      }
      if (!state.quest.done && state.quest.region === region.id && state.quest.x === column && state.quest.y === row) {
        glyph = state.quest.glyph;
        style = 'quest';
        title = state.quest.title;
        classes.push('quest');
      }
      if (state.rockfalls.some((fall) => fall.x === column && fall.y === row)) {
        glyph = '!'; style = 'rubble'; title = 'Rockfall next turn'; classes.push('warning');
      }
      if (enemy) {
        glyph = enemy.glyph; style = 'enemy'; title = `${ENEMIES[glyph].name} / ${enemy.hp} HP`; classes.push('enemy');
      }
      if (state.player.x === column && state.player.y === row) {
        glyph = '@'; style = 'player'; title = 'You / one life'; classes.push('player');
      }
      cells.push(`<span class="${classes.join(' ')}" style="color:${PALETTE[style]}" title="${escapeText(title)}">${escapeText(glyph)}</span>`);
    }
    rows.push(`<div class="map-row">${cells.join('')}</div>`);
  }
  element('map').innerHTML = rows.join('');
  element('map-title').innerHTML = `<span class="region-index">${String(region.id).padStart(2, '0')} / 09</span>${escapeText(region.name)}`;
  const banner = element('route-banner');
  banner.className = `route-banner${state.phase === 'RETURN' ? ' return' : ''}`;
  banner.innerHTML = state.phase === 'RETURN'
    ? `<strong>RETURN — THE PASS HAS CHANGED</strong><span>X GATE ${state.world.sealedEdge} SEALED</span>`
    : '<strong>OUTBOUND / THE CROWN IS ONLY HALFWAY</strong><span>FIND THE QUEST. COME HOME.</span>';
  const legend = [['#', 'rock'], ['.', 'trail'], [',', 'scree'], ['^', 'high ground'], ['T', 'cover'], ['=', 'ice'], ['0', 'chasm'], ['~', 'fog'], [';', 'flood'], ['+', 'gate'], ['X', 'rubble'], ['<', 'home'], ['c r L e', 'gear'], ['w g W', 'foes']];
  element('legend').innerHTML = legend.map(([glyph, label]) => `<span><b style="color:${PALETTE[TERRAINS[glyph]?.color] ?? PALETTE.gear}">${escapeText(glyph)}</b>${label}</span>`).join('');
  const period = state.phase === 'RETURN' ? 4 : 6;
  element('map-note').innerHTML = state.turn % period === period - 1
    ? 'WIND &gt;&gt; NEXT TURN<br>Shelter in T pines.'
    : state.phase === 'RETURN'
      ? `${region.id === state.world.floodRegion ? '; FLOODED LOWLANDS' : 'STORM / PASS CHANGED'}<br>Home: R1, exit &lt;`
      : '@ you · * &amp; A quest<br>? clue · ! supplies';
}

function drawInventory(state) {
  const hazardLabels = { crampons: '= ice', rope: '0 gaps', lantern: '~ fog', ember: 'fire/chill', shield: '! falls' };
  const gearRows = Object.entries(GEAR).map(([key, item]) => {
    const carried = state.player.gear.includes(key);
    return `<div class="gear-row${carried ? ' carried' : ''}"><span class="check">${carried ? '+' : '·'}</span><span>${escapeText(item.name)}</span><small>${hazardLabels[key]}</small></div>`;
  }).join('');
  const miniature = state.world.regions.map((region) => {
    const active = region.id === state.player.region;
    const objective = region.id === state.quest.region;
    const glyph = active ? `@${region.id}` : objective ? `${region.id}${state.quest.glyph}` : region.id;
    const classes = `mini-cell${state.visited.includes(region.id) ? ' visited' : ''}${active ? ' current' : ''}${objective ? ' objective' : ''}`;
    return `<div class="${classes}" title="Region ${region.id}: ${escapeText(region.name)}">${glyph}</div>`;
  }).join('');
  element('inventory').innerHTML = `<div><div class="section-label">GEAR <span>${state.player.gear.length}/5 CARRIED</span></div><div class="gear-list">${gearRows}</div></div><div class="overview"><div class="section-label">PASS · LIT = SEEN</div><div class="mini-grid">${miniature}</div><div class="mini-note">@ you · ${state.quest.glyph} quest</div></div>`;
}

function drawEncounter(state) {
  const encounter = encounterOptions(state);
  if (!encounter || state.status !== 'playing') {
    element('encounter').innerHTML = '<div class="section-label">THE MOUNTAIN’S TERMS <span>KEYBOARD TURNS</span></div><div class="field-note"><b>^</b> height hits harder. <b>T</b> pines soften a blow.<br><b>2</b> brace, then strike: survive, then commit.<br>Carry the right gear. Read the wind.<br><b>One quest. Nine ridges. A different way home.</b></div>';
    return;
  }
  const enemy = encounter.enemy;
  element('encounter').innerHTML = `<div class="section-label">ENCOUNTER / ${escapeText(ENEMIES[enemy.glyph].name.toUpperCase())}<span class="enemy-health">${enemy.hp} HP · ${encounter.reach} TILE${encounter.reach > 1 ? 'S' : ''}</span></div>${encounter.options.map((option) => `<div class="option"><kbd>${option.key}</kbd><strong>${option.label}</strong><span>${escapeText(option.detail)}</span></div>`).join('')}`;
}

function drawVitals(state) {
  const player = state.player;
  element('vitals').innerHTML = `<div><div class="bar-label">HP / ONE LIFE<strong>${player.hp} / ${player.maxHp}</strong></div><div class="bar"><i style="width:${Math.max(0, player.hp / player.maxHp * 100)}%"></i></div></div><div><div class="bar-label">STAMINA<strong>${player.stamina} / ${player.maxStamina}</strong></div><div class="bar stamina"><i style="width:${player.stamina / player.maxStamina * 100}%"></i></div></div>`;
}

function drawOutcome(state) {
  const victory = state.status === 'victory';
  const gear = state.player.gear.map((key) => GEAR[key].name).join(' · ') || 'None';
  const mountain = String.raw`                 /\
          /\    /  \     /\
     /\  /  \__/    \___/  \
 ___/  \/       @           \___`;
  const result = state.quest.done ? (victory ? 'DONE + RETURNED' : 'DONE / NOT HOME') : 'UNFINISHED';
  return `<section class="outcome${victory ? '' : ' dead'}"><div class="kicker">${victory ? 'THE MOUNTAIN KEEPS ITS SILENCE. YOU KEEP YOUR LIFE.' : 'ONE LIFE / PERMADEATH / RUN OVER'}</div><pre class="summit-art">${escapeText(mountain)}</pre><h2>${victory ? 'PASS CROSSED' : 'THE TRAIL ENDS HERE'}</h2><div class="summary">${victory ? 'You answered the call. And found your way home.' : escapeText(state.cause)}</div><div class="outcome-grid"><div><span>SEED</span><strong>${state.seed}</strong></div><div><span>QUEST</span><strong>${result}</strong></div><div><span>RANK / SCORE</span><strong>${state.outcome.rank} / ${state.outcome.score}</strong></div><div><span>TURNS</span><strong>${state.turn}</strong></div><div><span>HP LEFT</span><strong>${state.player.hp} / ${state.player.maxHp}</strong></div><div><span>REGIONS ${victory ? 'VISITED' : 'REACHED'}</span><strong>${state.visited.length} / 9${victory ? '' : ` · LAST ${state.player.region}`}</strong></div></div><div class="outcome-gear">${escapeText(state.quest.title)} ${state.quest.done ? '✓' : '— not completed'}<br>GEAR: ${escapeText(gear)}</div><div class="retry">[R] retry this seed &nbsp; / &nbsp; [N] a new mountain</div></section>`;
}

function drawHelp() {
  return `<section class="outcome help"><div class="kicker">A FIELD GUIDE TO COMING HOME</div><h2>Nine ridges. One life.</h2><div class="help-grid"><div><p><b>Arrows / WASD / hjkl</b> move.<br><b>. / Space</b> wait and recover stamina.<br><b>g</b> collect (also automatic).<br><b>1</b> strike; bump enemies to attack.<br><b>2</b> brace: halve next hit, +2 next strike.<br><b>3</b> throw: 1 ranged damage, draws foes.<br><b>4</b> step onto an adjacent high tile ^.<br><b>R</b> retry seed; <b>N</b> random new seed.<br><b>Shift+H / ? / Escape</b> close this guide.</p></div><div><p><b>THE QUEST</b><br>Exactly one per seed: take <b>*</b>, break <b>&amp;</b>, or defeat <b>A</b>. The TRUE CLUE never lies. A shrine without a lantern needs three waits beside it; fog hurts each turn.</p><p><b>THE RETURN</b><br>The quest grants one <b>12 HP respite</b> and full stamina. Then: <b>X</b> avalanche, <b>;</b> flood, stronger wind and enemies. Return to <b>region 1, exit &lt;</b>. Death ends the run.</p></div></div><p><b>GEAR &amp; TERRAIN</b> c Crampons: = ice. r Rope: 0 gaps / ; current. L Lantern: ~ fog / &amp; shrine. e Ember Charm: A fire / W chill. b Shield: ! falling stone. ^ high ground adds 1 damage and prevents 1; T cover prevents 1. Scree , can drain stamina. w wolves, g charging goats, W wraiths; ! warns of next-turn rockfall. Wind &gt;&gt; pushes east; T shelters you.</p><div class="retry">[Shift+H] or [Escape] back to the trail</div></section>`;
}

function journalLines(state) {
  const lines = [];
  for (const entry of state.log.slice(-4)) {
    const words = entry.text.split(' ');
    let line = '';
    let first = true;
    for (const word of words) {
      if (line && `${line} ${word}`.length > 50) {
        lines.push({ ...entry, text: line, first });
        first = false;
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push({ ...entry, text: line, first });
  }
  return lines.slice(-4).map((entry) => `<div class="log-line ${entry.tone}"><time>${entry.first ? String(entry.turn).padStart(3, '0') : ''}</time><span>${escapeText(entry.text)}</span></div>`).join('');
}

export function render(state) {
  const region = currentRegion(state);
  drawMap(state);
  element('hud-meta').innerHTML = `<div class="meta-top"><span>SEED <b>${state.seed}</b></span><span>TURN <b>${String(state.turn).padStart(3, '0')}</b></span><span>${state.phase}</span></div><div class="region-label"><span>REGION ${region.id}/9</span> &nbsp;${escapeText(region.name)}</div>`;
  element('quest-panel').innerHTML = `<div class="section-label">YOUR ONE QUEST ${state.quest.done ? '<span class="done-tag">DONE</span>' : `<span>${state.quest.glyph} REGION ${state.quest.region}/9</span>`}</div><div class="quest-title">${escapeText(state.quest.title)}</div><div class="clue"><b>TRUE CLUE</b>${escapeText(state.quest.clue)}</div>`;
  drawInventory(state);
  drawVitals(state);
  drawEncounter(state);
  element('log').innerHTML = `<div class="section-label">TRAIL JOURNAL <span>${state.phase === 'RETURN' ? 'HOME IS REGION 1' : 'EVERY KEY IS A TURN'}</span></div>${journalLines(state)}`;
  element('overlay').innerHTML = state.help ? drawHelp() : state.status !== 'playing' ? drawOutcome(state) : '';
  element('credits').textContent = CREDITS;
  element('phase-footer').textContent = state.phase === 'RETURN' ? 'RETURN — THE PASS HAS CHANGED' : 'NO SAVES. NO SECOND LIFE.';
  document.body.dataset.status = state.status;
  document.body.dataset.ready = 'true';
}
