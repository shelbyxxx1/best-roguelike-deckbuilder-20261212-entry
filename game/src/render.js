import { CARDS, getCard } from './cards.js';
import { living } from './battle.js';
import { intentText } from './enemies.js';
import { NODE_TYPES, availableNodes, nodePosition } from './map.js';
import { STATUS, RELICS, POTIONS, duration } from './state.js';
import { creature, gardener, icon } from './art.js';
import { isMuted } from './audio.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const button = (action, text, extra = '', value = '', disabled = false) => `<button class="button ${extra}" data-action="${action}" data-value="${esc(value)}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const bar = (value, maximum, className) => `<div class="health-track ${className}"><span style="width:${Math.max(0, Math.min(100, value / maximum * 100))}%"></span></div>`;
const graphic = name => `<span class="small-icon">${icon(name)}</span>`;

function relics(run) {
  return run.relics.length ? run.relics.map(id => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${icon(RELICS[id].icon)}<span>${esc(RELICS[id].name)}</span></span>`).join('') : '<span class="relic-empty">Soon to be adorned</span>';
}

function topbar(run) {
  return `<header class="runbar">
    <a class="brand-mini" href="#" aria-label="Glasshouse Circuit">${icon('leaf')} <span>GLASSHOUSE<br><b>CIRCUIT</b></span></a>
    <span class="run-stat"><span class="stat-icon hp-icon">${icon('heart')}</span><b>${run.hp}<small> / ${run.maxHp}</small></b><span>HEALTH</span></span>
    <span class="run-stat"><span class="stat-icon gold-icon">${icon('coin')}</span><b>${run.gold}</b><span>GOLD</span></span>
    <span class="run-stat floor-stat"><span class="stat-icon">${icon('pot')}</span><b>${Math.min(run.floor, 7)} <small>/ 7</small></b><span>FLOOR</span></span>
    <button class="deck-counter" data-action="inspect" data-value="deck" title="View your deck (D)">${icon('cards')}<b>${run.deck.length}</b><span>DECK</span></button>
    <div class="relic-strip">${relics(run)}</div>
    <button class="sound-button" data-action="mute" title="Toggle sound (M)">${icon(isMuted() ? 'mute' : 'sound')}</button>
  </header>`;
}

function tabs() {
  return '<div class="garden-header"><span>☼ &nbsp;THE SUNROOM / FIELD NOTES</span><span class="greenhouse-note">An independent botanical adventure &nbsp;✿ <button class="guide-button" data-action="help" title="How to play">FIELD GUIDE ?</button></span></div>';
}

function title(run) {
  return `<section class="title-screen">
    <div class="title-copy">
      <span class="eyebrow">✿ &nbsp;A BOTANICAL ROGUELIKE DECKBUILDER</span>
      <h1>GLASSHOUSE<br><i>CIRCUIT</i><span class="title-star">✳</span></h1>
      <p class="title-pitch">Sow a little chaos.<br>Grow your way out.</p>
      <div class="title-rule"><span>✿</span></div>
      <label class="seed-label" for="seed-input">YOUR GARDEN’S SEED</label>
      <div class="seed-input-line"><input id="seed-input" maxlength="48" value="${esc(run.seed)}" aria-label="Run seed"><span>✧</span></div>
      ${button('start', 'START RUN · THE GLASSHOUSE AWAITS <span>→</span>', 'primary start-button')}
      <button class="text-button" data-action="help">${icon('book')} How to play · A little field guide</button>
      <div class="title-assurance">SEVEN FLOORS &nbsp;✿&nbsp; ONE EXTRAORDINARY GARDEN</div>
    </div>
    <div class="title-art-wrap"><div class="title-art-backdrop"></div>${gardener()}<span class="botanical-tag tag-one">A GOOD DAY TO<br>GROW SOMETHING.</span><span class="botanical-tag tag-two">HERBARIUM · NO. 07</span><span class="stem-doodle">⌁</span></div>
  </section>${run.modal ? modal(run) : ''}`;
}

function mapScreen(run) {
  const open = new Set(availableNodes(run).map(node => node.id));
  const columns = Array.from({ length: 7 }, (_, floor) => run.map.filter(node => node.floor === floor + 1));
  const connectors = run.map.flatMap(node => node.next.map(nextId => {
    const next = run.map.find(item => item.id === nextId);
    const start = nodePosition(node);
    const end = nodePosition(next);
    return `<path class="route-line ${run.visited.includes(node.id) && run.visited.includes(next.id) ? 'route-traveled' : ''}" d="M ${start.x} ${start.y - 9} C ${start.x + 70} ${start.y - 9}, ${end.x - 70} ${end.y - 9}, ${end.x} ${end.y - 9}"/>`;
  })).join('');
  const columnMarkup = columns.map((nodes, column) => `<div class="route-column ${column === 6 ? 'final-column' : ''}">${nodes.map((node, index) => {
    const reachable = open.has(node.id);
    const visited = run.visited.includes(node.id);
    const at = nodePosition(node);
    const definition = NODE_TYPES[node.type];
    return `<button class="route-node ${node.type} ${reachable ? 'available' : ''} ${visited ? 'visited' : ''} ${node.type === 'boss' ? 'boss-node' : ''}" data-action="node" data-value="${node.id}" style="--node-y:${at.y}px" ${!reachable ? 'disabled' : ''} aria-label="Floor ${node.floor}: ${esc(definition.short)}">
      <span class="node-orb">${icon(definition.icon)}${visited ? '<span class="visited-check">✓</span>' : ''}</span><span class="node-label">${esc(definition.short)}</span>
    </button>${column === 2 && index === 2 ? '<span class="route-landmark">THE FERN GALLERY</span>' : ''}`;
  }).join('')}</div>`).join('');
  return `${topbar(run)}${tabs()}<section class="screen-shell map-screen">
    <div class="section-heading"><div><span class="eyebrow">FLOOR ${Math.min(run.floor + 1, 7)} / 7 &nbsp;·&nbsp; YOUR JOURNEY</span><h2>Choose your <i>path.</i></h2><p>Every good garden takes the occasional unexpected turn.</p></div><div class="map-key"><span><i class="key-dot battle"></i> Battle</span><span><i class="key-dot event"></i> Discovery</span><span><i class="key-dot rest"></i> A little rest</span><span><i class="key-dot elite"></i> Elite</span></div></div>
    <div class="route-board"><div class="route-caption">THE GLASSHOUSE CIRCUIT <span>GROW AT YOUR OWN PACE</span></div><div class="route-track"><svg class="route-connectors" viewBox="0 0 1120 325" preserveAspectRatio="none" aria-hidden="true">${connectors}</svg>${columnMarkup}</div><div class="route-floor-labels">${Array.from({ length: 7 }, (_, index) => `<span>FLOOR 0${index + 1}</span>`).join('')}</div></div>
    ${run.message ? `<p class="map-message">${graphic('petal')}${esc(run.message)}</p>` : ''}
    <div class="map-footer"><span>${graphic('book')} Click an open node to plot your next stop.</span><span>✧ &nbsp;SEED: <b>${esc(run.seed)}</b></span></div>
  </section>${run.modal ? modal(run) : ''}`;
}

function statusChips(actor, prefix = '') {
  return Object.entries(actor.status || {}).filter(([, amount]) => amount > 0).map(([key, amount]) => {
    const definition = STATUS[key];
    if (!definition) return '';
    return `<span class="status-chip status-${key}" title="${esc(definition.name)}: ${esc(definition.text)}"><b>${definition.symbol}</b><span>${esc(definition.name)}</span> ${amount}</span>`;
  }).join('');
}

function cardMarkup(instance, index, run) {
  const card = getCard(instance);
  const selected = run.battle.selected === instance.uid;
  const unavailable = run.battle.phase !== 'player' || card.cost > run.battle.energy;
  return `<button class="playing-card ${card.rarity} ${card.type} ${selected ? 'selected' : ''} ${unavailable ? 'unavailable' : ''}" data-action="card" data-value="${instance.uid}" style="--card-angle:${(index - (run.battle.hand.length - 1) / 2) * 1.5}deg;" aria-label="${index + 1}. ${esc(card.name)}, ${card.cost} Sunlight. ${esc(card.text)}">
    <span class="card-energy">${card.cost}</span><span class="card-rarity">${esc(card.rarity)}</span><span class="card-art">${icon(card.icon)}</span><span class="card-title">${esc(card.name)}</span><span class="card-type">${esc(card.type.toUpperCase())}</span><span class="card-rules">${esc(card.text)}</span><span class="card-shortcut">${index + 1}</span>
  </button>`;
}

function pile(name, cards, glyph, kind = '') {
  return `<button class="pile ${kind}" data-action="inspect" data-value="${name}" title="Inspect ${name} pile"><span class="pile-stack">${glyph}</span><b>${cards.length}</b><span>${name.toUpperCase()}</span></button>`;
}

function intentBadge(enemy, run) {
  const intent = enemy.intent;
  const attackLike = intent.kind === 'attack' || (intent.kind === 'debuff' && intent.damage);
  const badgeIcon = intent.kind === 'attack' || (intent.kind === 'debuff' && intent.damage) ? 'swords' : intent.kind === 'defend' ? 'shield' : intent.kind === 'buff' ? 'spiral' : 'dew';
  const typeName = intent.kind === 'attack' ? 'ATTACK' : intent.kind === 'defend' ? 'DEFEND' : intent.kind === 'buff' ? 'GROWING' : intent.kind === 'debuff' ? 'DEBUFF' : 'SPROUTING';
  return `<div class="enemy-intent ${attackLike ? 'attack-intent' : `${intent.kind}-intent`}"><span class="intent-icon">${icon(badgeIcon)}</span><span class="intent-copy"><b>${esc(intentText(enemy, run.battle.player))}</b><small>${typeName}</small></span></div>`;
}

function playerPanel(run) {
  const amount = run.battle.player.block;
  return `<aside class="player-panel"><div class="player-portrait"><div class="portrait-glow"></div>${gardener()}${run.battle.fx.filter(item => item.target === 'player').map(item => `<span class="float-number float-${item.kind}" data-fx="${item.key}">${esc(item.text)}</span>`).join('')}</div>
    <span class="player-name">THE GARDENER <span>✿</span></span>
    ${bar(run.hp, run.maxHp, 'player-health')}<div class="player-vitals"><b>♥ &nbsp;${run.hp} <small>/ ${run.maxHp}</small></b>${amount ? `<b class="block-label">${icon('shield')} ${amount}</b>` : '<span class="block-label">NO BLOCK</span>'}</div>
    <div class="player-status-row">${statusChips(run.battle.player)}</div>
    ${run.potions.length ? `<div class="potion-bar"><span>FIELD REMEDIES</span>${run.potions.map((id, index) => `<button class="potion-button" data-action="potion" data-value="${index}" title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].text)}. Click to drink, or press P for first potion.">${icon(POTIONS[id].icon)}<span>${esc(POTIONS[id].name)}</span></button>`).join('')}</div>` : '<div class="potion-empty">NO TONICS · NO SHORTCUTS</div>'}
  </aside>`;
}

function enemyCard(enemy, index, run) {
  const selected = run.battle.selected;
  const validTarget = selected && getCard(run.battle.hand.find(card => card.uid === selected)).target;
  const fx = run.battle.fx.filter(item => item.target === enemy.uid);
  return `<article class="enemy-panel ${enemy.elite ? 'elite-enemy' : ''} ${enemy.id === 'boss' ? 'boss-enemy' : ''} ${validTarget ? 'targetable' : ''} ${fx.some(item => item.kind === 'damage') ? 'just-hit' : ''}" data-action="target" data-value="${enemy.uid}" tabindex="${validTarget ? '0' : '-1'}" aria-label="${esc(enemy.name)}: ${enemy.hp} of ${enemy.maxHp} health; ${esc(intentText(enemy, run.battle.player))}">
    ${enemy.id === 'boss' ? `<span class="boss-phase">${enemy.phase === 2 ? 'PHASE II &nbsp;·&nbsp; FULL BLOOM' : 'PHASE I &nbsp;·&nbsp; THE CROWNED GARDEN'}</span>` : enemy.elite ? '<span class="boss-phase elite-banner">ELITE ENCOUNTER</span>' : ''}
    <div class="enemy-art-wrap">${creature(enemy.id)}${fx.map(item => `<span class="float-number float-${item.kind}" data-fx="${item.key}">${esc(item.text)}</span>`).join('')}</div>
    <div class="enemy-name-row"><h3>${esc(enemy.name)}</h3>${enemy.id === 'boss' && enemy.phase === 2 ? '<span class="phase-dot">II</span>' : ''}</div>
    ${bar(enemy.hp, enemy.maxHp, 'enemy-health')}<div class="enemy-vitals"><b>${enemy.hp} <small>/ ${enemy.maxHp}</small></b>${enemy.block ? `<b class="enemy-block">${icon('shield')} ${enemy.block}</b>` : '<span class="enemy-block">NO BLOCK</span>'}</div>
    <div class="enemy-status">${statusChips(enemy)}${run.battle.seeds.some(seed => seed.target === enemy.uid) ? `<span class="status-chip seed-chip" title="Seeds Bloom at the start of your next turn. Damage ignores Block. Any orphaned Seed moves to another enemy.">❧ Bloom ${run.battle.seeds.filter(seed => seed.target === enemy.uid).reduce((sum, seed) => sum + seed.damage, 0)}</span>` : ''}</div>${intentBadge(enemy, run)}
    ${validTarget ? `<span class="target-prompt">${index === run.battle.targetIndex ? '↵ ENTER' : 'TARGET'} · CLICK</span>` : ''}
  </article>`;
}

function battleScreen(run) {
  const battle = run.battle;
  const selected = battle.selected && battle.hand.find(card => card.uid === battle.selected);
  const selectedDefinition = selected && getCard(selected);
  const targetable = selectedDefinition?.target;
  const phaseText = battle.phase === 'player' ? 'YOUR TURN' : battle.phase === 'enemies' ? 'THE GARDEN RESPONDS' : battle.phase === 'won' ? 'CLEAR SKIES' : 'CLOSED FOR THE EVENING';
  return `${topbar(run)}${tabs()}<section class="screen-shell battle-screen ${battle.node.type === 'boss' ? 'boss-battle' : ''}">
    <div class="battle-heading"><div><span class="eyebrow">FLOOR ${String(run.floor).padStart(2, '0')} &nbsp;·&nbsp; TURN ${String(battle.turn).padStart(2, '0')} &nbsp;·&nbsp; ${battle.node.type === 'boss' ? 'THE LAST FLOWER' : battle.node.type === 'elite' ? 'AN UNUSUAL SPECIMEN' : 'A LITTLE TROUBLE'}</span><h2>GLASSHOUSE <i>CIRCUIT</i></h2></div><span class="turn-chip"><i></i>${phaseText}</span></div>
    <div class="combat-arena ${targetable ? 'choosing-target' : ''}">
      <div class="arena-vines vine-left" aria-hidden="true">⌁ &nbsp;✿</div><div class="arena-vines vine-right" aria-hidden="true">✧ &nbsp;⌁</div>
      ${playerPanel(run)}
      <div class="enemy-roster">${battle.enemies.filter(enemy => enemy.hp > 0).map((enemy, index) => enemyCard(enemy, index, run)).join('')}</div>
      <div class="arena-caption">${battle.node.type === 'boss' ? 'THE HEART OF THE GLASSHOUSE' : 'A QUICK STUDY IN GARDEN VARIETY'}</div>
    </div>
    <div class="combat-dock">
      <div class="pile-row">${pile('draw', battle.draw, '↻')}${pile('discard', battle.discard, '⌑')}${pile('exhaust', battle.exhaust, '✦', 'exhaust-pile')}</div>
      <button class="energy-orb" data-action="help" title="Current / maximum Sunlight. Click to view the field guide."><span class="energy-halo"></span>${icon('sun')}<b>${battle.energy}<small>/${battle.maxEnergy}</small></b><span>SUNLIGHT</span></button>
      <div class="turn-message ${targetable ? 'target-message' : ''}">${targetable ? `<span class="message-sprout">${icon('arrow')}</span>` : `<span class="message-sprout">${icon('petal')}</span>`}<span>${esc(battle.log)}</span></div>
      ${button('end', 'END TURN <span>↗</span>', 'end-button')}
    </div>
    <div class="hand-area"><div class="hand-header"><span>YOUR HAND <b>${battle.hand.length}</b> &nbsp;·&nbsp; DECK ${run.deck.length}</span><span>CHOOSE A CARD &nbsp;✿&nbsp; CLICK A TARGET &nbsp;✿&nbsp; <kbd>1</kbd>–<kbd>5</kbd> SELECT &nbsp; <kbd>ESC</kbd> CANCEL</span><span>DRAW ${battle.draw.length} &nbsp;·&nbsp; DISCARD ${battle.discard.length} &nbsp;·&nbsp; EXHAUST ${battle.exhaust.length}</span></div>
      <div class="hand-cards">${battle.hand.length ? battle.hand.map((card, index) => cardMarkup(card, index, run)).join('') : '<span class="hand-empty">A clear patch of earth. End your turn to draw again.</span>'}</div>
    </div>
    ${run.modal ? modal(run) : ''}
  </section>`;
}

function rewardScreen(run) {
  return `${topbar(run)}${tabs()}<section class="screen-shell reward-screen"><div class="botanical-confetti">✿ &nbsp; ❋ &nbsp; ✼ &nbsp; ❀ &nbsp; ✳</div><span class="eyebrow">FLOOR ${String(run.floor).padStart(2, '0')} COMPLETE &nbsp;·&nbsp; ROOM TO GROW</span><h2>Something <i>good</i> took root.</h2><p>The greenhouse is a little quieter. Choose what comes with you.</p>
    <div class="reward-summary"><span>${icon('coin')} +${run.reward.gold} gold</span>${run.reward.relic ? `<span>${icon(RELICS[run.reward.relic].icon)} ELITE RELIC: ${esc(RELICS[run.reward.relic].name)}</span>` : '<span>✿ A thoughtful harvest</span>'}</div>
    <span class="reward-overline">A NEW CARD FOR YOUR COLLECTION</span><div class="reward-cards">${run.reward.cards.map((id, index) => {
      const instance = getCard({ id, upgraded: false, uid: `reward-${id}` });
      return `<button class="reward-pick ${instance.rarity}" data-action="reward" data-value="${id}"><span class="pick-number">0${index + 1} &nbsp;·&nbsp; ${instance.rarity.toUpperCase()}</span><span class="reward-art">${icon(instance.icon)}</span><b>${esc(instance.name)}</b><small>${instance.type.toUpperCase()} &nbsp;·&nbsp; ${instance.cost} SUNLIGHT</small><span>${esc(instance.text)}</span><span class="pick-cta">ADD TO MY DECK &nbsp;↗</span></button>`;
    }).join('')}</div>
    ${run.reward.relic ? `<p class="relic-reward-note">✧ ${esc(RELICS[run.reward.relic].name)} joins your collection. <span title="${esc(RELICS[run.reward.relic].text)}">Its effect takes hold immediately.</span></p>` : ''}
    ${button('reward', 'LEAVE ROOM TO GROW <span>→</span>', 'text-button reward-skip', 'skip')}
  </section>${run.modal ? modal(run) : ''}`;
}

function restScreen(run) {
  return `${topbar(run)}${tabs()}<section class="screen-shell side-screen"><div class="side-card rest-card"><div class="side-art">${icon('pot')}</div><span class="eyebrow">A QUIET PLACE TO PAUSE</span><h2>The potting <i>bench.</i></h2><p>Warm sun through the glass. Someone’s left a cup of thyme tea. Tend to yourself or to your deck.</p><div class="side-choices">${button('rest', `${icon('heart')} <span><b>Rest & recover</b><small>Restore 30% of your maximum HP.</small></span>`, 'choice-button', 'heal')}${button('rest', `${icon('prism')} <span><b>Upgrade a card</b><small>Give one card’s effect a permanent boost.</small></span>`, 'choice-button', 'upgrade')}</div>${button('leave', 'HEAD BACK TO THE PATH →', 'text-button')}</div>${run.modal ? modal(run) : ''}</section>`;
}

function shopScreen(run) {
  const shop = run.shop;
  return `${topbar(run)}${tabs()}<section class="screen-shell shop-screen">
    <span class="eyebrow">A LITTLE COMMERCE NEVER HURT A GARDEN</span><h2>The seed <i>stall.</i></h2><p>A glass jar jingles gently in the breeze.</p>
    <div class="shop-grid"><div class="shop-offer"><span class="offer-label">PRESSED SEEDS · CARDS</span>${shop.cards.map((offer, index) => `<div class="shop-card ${offer.sold ? 'sold' : ''}"><div>${graphic(CARDS[offer.id].icon)}<b>${esc(CARDS[offer.id].name)}</b><small>${esc(CARDS[offer.id].type)} · ${esc(CARDS[offer.id].text)}</small></div>${button('buy', offer.sold ? 'SOLD' : `${offer.price} ${icon('coin')}`, 'buy-button', `card-${index}`, offer.sold || run.gold < offer.price)}</div>`).join('')}</div>
    <div class="shop-offer shop-specials"><span class="offer-label">A FEW OTHER NICE THINGS</span><div class="shop-tile">${graphic(RELICS[shop.relic]?.icon || 'leaf')}<b>${esc(shop.relic ? RELICS[shop.relic].name : 'All relics collected')}</b><small>${esc(shop.relic ? RELICS[shop.relic].text : 'Every memento in your collection.')}</small>${button('buy', shop.relicSold || !shop.relic ? 'SOLD' : '90 ✦', 'buy-button', 'relic', shop.relicSold || !shop.relic || run.gold < 90)}</div>
    <div class="shop-tile">${graphic(POTIONS[shop.potion].icon)}<b>${esc(POTIONS[shop.potion].name)}</b><small>${esc(POTIONS[shop.potion].text)}</small>${button('buy', shop.potionSold ? 'SOLD' : '25 ✿', 'buy-button', 'potion', shop.potionSold || run.gold < 25)}</div></div></div>
    ${run.message ? `<p class="map-message">${esc(run.message)}</p>` : ''}<div class="shop-lower">${button('buy', '✂ &nbsp; REMOVE A CARD · 45', 'text-button', 'remove', shop.removed || run.gold < 45 || run.deck.length <= 5)}<span>${shop.removed ? 'Removal used for this visit' : 'Once per visit · Keep at least 5 cards'}</span>${button('leave', 'BACK TO THE PATH →', 'primary')}</div>${run.modal ? modal(run) : ''}</section>`;
}

function eventScreen(run) {
  const blocked = id => {
    if (run.event === 'fountain') return id === '0' ? run.gold < 25 : id === '1' && run.hp <= 8;
    if (run.event === 'specimen') return id === '0' && run.hp <= 9;
    return id === '0' ? run.gold < 25 : id === '2' && run.hp <= 5;
  };
  const events = {
    fountain: { icon: 'dew', title: 'The forgotten fountain.', text: 'A brass fountain trickles quietly in the old Fern Gallery. Three leaves drift along the surface.', choices: [['0', 'A refreshing 25 gold drink', 'Restore 24 HP.'], ['1', 'Try the peculiar spring', 'Lose 8 HP, gain 8 maximum HP.'], ['2', 'Fish for fallen coins', 'Gain 30 gold.']] },
    specimen: { icon: 'petal', title: 'One curious specimen.', text: 'A luminous coral blossom peeks through the Victorian glass. It is breathtaking. It is probably poisonous.', choices: [['0', 'Examine it up close', 'Lose 9 HP, discover a rare card.'], ['1', 'Sell your careful sketch', 'Gain 35 gold.'], ['2', 'Rest here a moment', 'Restore 10 HP.']] },
    bee: { icon: 'pollen', title: 'An unexpected pollinator.', text: 'A clockwork bee clicks its way out of a sleeping orchid. It offers a bargain. It always does.', choices: [['0', 'Wind the little bee', '25 gold for a relic.'], ['1', 'Take its honey instead', 'Gain a Bottled Noon potion.'], ['2', 'Accept its sting-and-silver deal', 'Lose 5 HP, gain 50 gold.']] },
  }[run.event];
  return `${topbar(run)}${tabs()}<section class="screen-shell side-screen event-screen"><div class="side-card"><div class="side-art">${icon(events.icon)}</div><span class="eyebrow">A SMALL MYSTERY AMONG THE PETALS</span><h2>${esc(events.title)}</h2><p>${esc(events.text)}</p><div class="side-choices">${events.choices.map(([id, title, detail]) => button('event', `<span class="choice-number">0${Number(id) + 1}</span><span><b>${esc(title)}</b><small>${esc(detail)}</small></span><span class="choice-arrow">→</span>`, 'choice-button', id, blocked(id))).join('')}</div>${run.message ? `<p class="event-message">${esc(run.message)}</p>` : ''}</div></section>`;
}

function screenEnd(run, won) {
  const boss = run.battle?.enemies[0];
  const elapsed = duration(run);
  return `${topbar(run)}${tabs()}<section class="end-screen ${won ? 'victory' : 'defeat'}"><div class="end-art">${won ? creature('boss') : creature('splitpod')}</div><span class="eyebrow">${won ? 'THE LAST FLOWER · FLOOR 07' : `FLOOR ${String(run.floor).padStart(2, '0')} · THE GARDEN RESTS`}</span><h1>${won ? 'An excellent<br><i>growing season.</i>' : 'The garden<br><i>will be here.</i>'}</h1><p>${won ? 'The Crownless Rose nods to you. Light floods the glasshouse. Every leaf, somehow, seems to exhale.' : `${boss ? 'A difficult bloom; an honorable ending.' : 'Some seeds take a little longer. That’s all.'} The glasshouse keeps the light on for next time.`}</p><div class="summary-grid"><div><b>${run.floor} / 7</b><span>FLOORS</span></div><div><b>${run.deck.length}</b><span>CARDS</span></div><div><b>${run.gold}</b><span>GOLD FOUND</span></div><div><b>${run.stats.turns}</b><span>TURNS</span></div><div><b>${elapsed}</b><span>TIME</span></div><div><b>${esc(run.seed)}</b><span>GARDEN SEED</span></div></div><p class="run-sprout-line">✿ &nbsp; ${run.stats.blooms} blooms &nbsp; · &nbsp; ${run.stats.pruned} cards pruned &nbsp; · &nbsp; ${run.relics.length} little mementos</p>${button('restart', 'PLANT ANOTHER RUN <span>↗</span>', 'primary start-button')}${button('help', 'READ THE FIELD GUIDE', 'text-button')}</section>${run.modal ? modal(run) : ''}`;
}

function modal(run) {
  const definition = run.modal.type;
  if (definition === 'help') return `<div class="modal-backdrop" data-action="close"><section class="modal field-guide" role="dialog" aria-modal="true" aria-label="Field guide" data-stop-propagation><button class="modal-close" data-action="close">×</button><span class="eyebrow">A FEW USEFUL FIELD NOTES</span><h2>How to <i>flourish.</i></h2><div class="guide-columns"><div><b>01 · CHOOSE YOUR PATH</b><p>Follow the branching glasshouse trail for seven floors. Potting benches restore health, seed stalls sell useful finds, and events are never quite the same twice.</p></div><div><b>02 · SPEND SUNLIGHT</b><p>Click a card to play it. For a card with a target, choose a creature. Number keys 1–5 select cards; Enter selects a target; Esc cancels. End Turn, or press E, when you’re ready.</p></div><div><b>03 · LET YOUR GARDEN GROW</b><p>Seeds bloom for delayed damage. Pollen hurts each turn. Block stops attacks, Thorns reflects them, and Weak and Vulnerable change their damage.</p></div><div><b>04 · LOOK AFTER YOURSELF</b><p>Use a potion in battle, save gold for the seed stall, and pause to upgrade at a potting bench. Most importantly: water, light, patience.</p></div></div>${button('close', 'LET’S GO &nbsp;→', 'primary')}</section></div>`;
  if (definition === 'upgrade' || definition === 'remove') {
    const upgrading = definition === 'upgrade';
    const cards = upgrading ? run.deck.filter(card => !card.upgraded) : run.deck;
    return `<div class="modal-backdrop"><section class="modal card-chooser" role="dialog" aria-modal="true"><button class="modal-close" data-action="close">×</button><span class="eyebrow">${upgrading ? 'A THOUGHTFUL LITTLE IMPROVEMENT' : '45 GOLD · ONCE PER VISIT'}</span><h2>${upgrading ? 'Choose a card to <i>upgrade.</i>' : 'Which card shall we <i>let go?</i>'}</h2><div class="upgrade-grid">${cards.map(card => {
      const definition = getCard(card);
      return `<button class="upgrade-pick" data-action="${upgrading ? 'upgrade' : 'remove'}" data-value="${card.uid}"><span class="upgrade-icon">${icon(definition.icon)}</span><span class="upgrade-copy"><b>${esc(definition.name)}</b><small>${esc(definition.text)}${upgrading ? ` → ${esc(CARDS[card.id].plusText)}` : ''}</small></span><span class="upgrade-arrow">${upgrading ? '↗' : '×'}</span></button>`;
    }).join('')}${!cards.length ? '<span class="empty-message">Every card in your deck has already been lovingly upgraded.</span>' : ''}</div>${upgrading ? '' : `<p>Cards cannot be recovered. The seed stall requires at least five cards.</p>`}</section></div>`;
  }
  if (definition === 'cards') {
    const collection = run.modal.pile === 'deck' ? run.deck : run.battle?.[run.modal.pile] || [];
    const heading = run.modal.pile === 'deck' ? 'Your <i>deck.</i>' : `The <i>${esc(run.modal.pile)} pile.</i>`;
    return `<div class="modal-backdrop" data-action="close"><section class="modal card-chooser pile-modal" role="dialog" aria-modal="true"><button class="modal-close" data-action="close">×</button><span class="eyebrow">${collection.length} PRESSINGS · NUMBER ${run.deck.length}</span><h2>${heading}</h2><div class="collection-grid">${collection.map(instance => {
      const card = getCard(instance);
      return `<article class="collection-card ${card.rarity}"><span>${icon(card.icon)}</span><b>${esc(card.name)}</b><small>${card.cost} SUNLIGHT · ${card.type.toUpperCase()} · ${card.rarity.toUpperCase()}</small><p>${esc(card.text)}</p></article>`;
    }).join('')}${!collection.length ? '<p class="empty-message">Not a leaf in sight. A fresh shuffle, perhaps?</p>' : ''}</div><p>Seed: ${esc(run.seed)} &nbsp;·&nbsp; <kbd>D</kbd> to inspect your deck &nbsp;·&nbsp; <kbd>ESC</kbd> to close</p></section></div>`;
  }
  return '';
}

export function render(app, run) {
  app.className = `app-view ${run.screen}`;
  if (run.screen === 'title') app.innerHTML = `${tabs()}${title(run)}`;
  else if (run.screen === 'map') app.innerHTML = mapScreen(run);
  else if (run.screen === 'battle') app.innerHTML = battleScreen(run);
  else if (run.screen === 'reward') app.innerHTML = rewardScreen(run);
  else if (run.screen === 'rest') app.innerHTML = restScreen(run);
  else if (run.screen === 'shop') app.innerHTML = shopScreen(run);
  else if (run.screen === 'event') app.innerHTML = eventScreen(run);
  else if (run.screen === 'win' || run.screen === 'lose') app.innerHTML = screenEnd(run, run.screen === 'win');
  else app.innerHTML = '<section class="side-screen"><p>Something is still growing…</p></section>';
}
