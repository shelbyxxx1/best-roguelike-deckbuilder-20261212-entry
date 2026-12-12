import { CARDS, getCard } from './cards.js';
import { addRelic, choose, createRun, earnGold, heal, newCard, POTIONS, RELICS } from './state.js';
import { availableNodes, generateMap } from './map.js';
import { createEnemy, setIntent } from './enemies.js';
import { endTurn, living, playCard, rewardOptions, startBattle, usePotion } from './battle.js';
import { render } from './render.js';
import { sound, toggleMute } from './audio.js';

const initialSeed = new URLSearchParams(location.search).get('seed') || 'SUNROOM-27';
let run = createRun(initialSeed);
const app = document.getElementById('app');

export const getRun = () => run;

function refresh() {
  render(app, run);
  document.getElementById('announcer').textContent = run.battle?.log || run.message || run.screen;
}

function enterNode(id) {
  if (run.screen !== 'map') return;
  const node = availableNodes(run).find(candidate => candidate.id === id);
  if (!node) return;
  run.lastNode = id;
  run.visited.push(id);
  run.floor = node.floor;
  run.message = '';
  if (['battle', 'elite', 'boss'].includes(node.type)) startBattle(run, node);
  else {
    run.screen = node.type;
    if (node.type === 'shop') {
      run.shop = {
        cards: rewardOptions(run).map(id => ({ id, price: CARDS[id].rarity === 'rare' ? 80 : CARDS[id].rarity === 'uncommon' ? 55 : 35, sold: false })),
        relic: choose(run, Object.keys(RELICS).filter(id => !run.relics.includes(id))),
        relicSold: false, potion: choose(run, Object.keys(POTIONS)), potionSold: false, removed: false,
      };
    }
    if (node.type === 'event') run.event = choose(run, ['fountain', 'specimen', 'bee']);
  }
  sound('select');
}

function selectCard(uid) {
  if (run.screen !== 'battle') return;
  const instance = run.battle.hand.find(card => card.uid === uid);
  if (!instance) return;
  const card = getCard(instance);
  if (card.cost > run.battle.energy) {
    run.battle.log = 'Not enough Sunlight. Play a Sunlight card, use a potion, or end your turn.';
    return;
  }
  if (card.target) {
    run.battle.selected = run.battle.selected === uid ? null : uid;
    run.battle.targetIndex = 0;
    run.battle.fx = [];
    run.battle.log = run.battle.selected ? `${card.name}: choose an enemy. Click a creature or press Enter. Esc to cancel.` : 'Card selection cancelled.';
    sound('select');
  } else if (playCard(run, uid)) sound(run.screen === 'win' ? 'win' : 'card');
}

function eventChoice(choice) {
  const rare = () => {
    const id = choose(run, Object.values(CARDS).filter(card => card.rarity === 'rare').map(card => card.id));
    run.deck.push(newCard(run, id));
    run.stats.cards++;
    return CARDS[id].name;
  };
  if (run.event === 'fountain') {
    if (choice === '0' && run.gold >= 25) {
      run.gold -= 25;
      heal(run, 24);
      run.message = 'The brass fountain washes the weariness from your hands. Restored 24 HP.';
    } else if (choice === '1' && run.hp > 8) {
      run.hp -= 8;
      run.maxHp += 8;
      run.message = 'You drink the strange spring. −8 HP, +8 maximum HP.';
    } else if (choice === '2') {
      earnGold(run, 30);
      run.message = 'You fish 30 forgotten gold from the fountain. Finders, keepers.';
    } else return;
  } else if (run.event === 'specimen') {
    if (choice === '0' && run.hp > 9) {
      run.hp -= 9;
      run.message = `The thorns leave their mark. −9 HP. Discovered ${rare()}.`;
    } else if (choice === '1') {
      earnGold(run, 35);
      run.message = 'You sell the specimen’s botanical sketch. +35 gold.';
    } else if (choice === '2') {
      heal(run, 10);
      run.message = 'A moment in the sun. Restored 10 HP.';
    } else return;
  } else {
    if (choice === '0' && run.gold >= 25) {
      run.gold -= 25;
      if (run.relics.includes('bee')) addRelic(run, choose(run, Object.keys(RELICS).filter(id => !run.relics.includes(id))));
      else addRelic(run, 'bee');
      run.message = 'A repaired clockwork bee settles on your shoulder. Gained a relic.';
    } else if (choice === '1') {
      run.potions.push('sunshine');
      run.message = 'The hive shares its warmest honey. Gained Bottled Noon.';
    } else if (choice === '2' && run.hp > 5) {
      run.hp -= 5;
      earnGold(run, 50);
      run.message = 'A few stings, a few coins. −5 HP, +50 gold.';
    } else return;
  }
  run.screen = 'map';
  sound('heal');
}

export function dispatch(action, value) {
  if (action === 'mute') {
    toggleMute();
    refresh();
    return;
  }
  if (action === 'help') run.modal = { type: 'help' };
  else if (action === 'close') run.modal = null;
  else if (action === 'inspect') run.modal = { type: 'cards', pile: value || 'deck' };
  else if (action === 'start' || action === 'restart') {
    const seed = action === 'start' ? document.getElementById('seed-input')?.value || initialSeed : run.seed;
    run = createRun(seed);
    run.map = generateMap(run);
    run.screen = 'map';
    sound('heal');
  } else if (run.modal) {
    if (action === 'upgrade' && run.modal.type === 'upgrade') {
      const card = run.deck.find(card => card.uid === value && !card.upgraded);
      if (card) {
        card.upgraded = true;
        run.message = `${CARDS[card.id].name} is now upgraded. A little care goes a long way.`;
        run.modal = null;
        run.screen = 'map';
        sound('heal');
      }
    }
    if (action === 'remove' && run.modal.type === 'remove' && run.gold >= 45 && run.deck.length > 5) {
      const index = run.deck.findIndex(card => card.uid === value);
      if (index >= 0) {
        run.deck.splice(index, 1);
        run.gold -= 45;
        run.shop.removed = true;
        run.modal = null;
        run.message = 'A lighter deck. Card removed for 45 gold.';
        sound('card');
      }
    }
  } else if (action === 'node') enterNode(value);
  else if (action === 'card' && run.screen === 'battle') selectCard(value);
  else if (action === 'target' && run.screen === 'battle') {
    if (run.battle.selected && playCard(run, run.battle.selected, value)) sound(run.screen === 'win' ? 'win' : 'hit');
  } else if (action === 'end' && run.screen === 'battle') {
    if (endTurn(run)) sound(run.screen === 'lose' ? 'lose' : run.screen === 'win' ? 'win' : run.screen === 'reward' ? 'heal' : 'hit');
  } else if (action === 'potion') {
    if (usePotion(run, Number(value))) sound('heal');
  } else if (action === 'reward' && run.screen === 'reward') {
    if (value !== 'skip' && !run.reward.cards.includes(value)) return;
    if (value !== 'skip') {
      run.deck.push(newCard(run, value));
      run.stats.cards++;
      run.message = `${CARDS[value].name} takes root in your deck.`;
    } else run.message = 'Room to grow. You leave the cards behind.';
    run.screen = 'map';
    sound('card');
  } else if (action === 'rest' && run.screen === 'rest') {
    if (value === 'heal') {
      const amount = heal(run, Math.ceil(run.maxHp * 0.3));
      run.message = `A cup of tea among the seedlings. Restored ${amount} HP.`;
      run.screen = 'map';
      sound('heal');
    } else if (run.deck.some(card => !card.upgraded)) run.modal = { type: 'upgrade' };
  } else if (action === 'buy' && run.screen === 'shop') {
    const shop = run.shop;
    let price = 0;
    if (value.startsWith('card-')) {
      const offer = shop.cards[Number(value.slice(5))];
      if (!offer || offer.sold || run.gold < offer.price) return;
      price = offer.price;
      offer.sold = true;
      run.deck.push(newCard(run, offer.id));
      run.stats.cards++;
      run.message = `${CARDS[offer.id].name} added to your collection.`;
    } else if (value === 'relic' && !shop.relicSold && shop.relic && run.gold >= 90) {
      price = 90;
      shop.relicSold = true;
      addRelic(run, shop.relic);
      run.message = `${RELICS[shop.relic].name} is yours.`;
    } else if (value === 'potion' && !shop.potionSold && run.gold >= 25) {
      price = 25;
      shop.potionSold = true;
      run.potions.push(shop.potion);
      run.message = `${POTIONS[shop.potion].name} bottled for the journey.`;
    } else if (value === 'remove' && !shop.removed && run.gold >= 45 && run.deck.length > 5) {
      run.modal = { type: 'remove' };
    } else return;
    run.gold -= price;
    sound('card');
  } else if (action === 'leave' && ['shop', 'rest'].includes(run.screen)) run.screen = 'map';
  else if (action === 'event' && run.screen === 'event') eventChoice(value);
  else if (action === 'cancel' && run.screen === 'battle') {
    run.battle.selected = null;
    run.battle.log = 'Card selection cancelled. A moment to think.';
  }
  refresh();
}

app.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (button?.classList.contains('modal-backdrop') && event.target.closest('.modal')) return;
  if (button && !button.disabled) dispatch(button.dataset.action, button.dataset.value || '');
  else if (event.target.classList.contains('modal-backdrop')) dispatch('close');
});

document.addEventListener('keydown', event => {
  if (event.target.matches('input, textarea')) {
    if (event.key === 'Enter' && run.screen === 'title') dispatch('start');
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'm') return dispatch('mute');
  if (key === 'escape') return dispatch(run.modal ? 'close' : 'cancel');
  if (run.modal) return;
  if (key === 'd' && run.screen !== 'title') return dispatch('inspect', 'deck');
  if (run.screen === 'battle') {
    if (key >= '1' && key <= '9') dispatch('card', run.battle.hand[Number(key) - 1]?.uid);
    if (key === 'e' || key === ' ') {
      event.preventDefault();
      dispatch('end');
    }
    if (key === 'p') dispatch('potion', '0');
    if (key === 'arrowleft' || key === 'arrowright') {
      event.preventDefault();
      const count = living(run).length;
      run.battle.targetIndex = (run.battle.targetIndex + (key === 'arrowleft' ? count - 1 : 1)) % count;
      refresh();
    }
    if (key === 'enter' && run.battle.selected) {
      event.preventDefault();
      dispatch('target', living(run)[run.battle.targetIndex]?.uid);
    }
  } else if (run.screen === 'map' && ['1', '2', '3'].includes(key)) {
    dispatch('node', availableNodes(run)[Number(key) - 1]?.id);
  } else if (run.screen === 'reward' && ['1', '2', '3'].includes(key)) {
    dispatch('reward', run.reward.cards[Number(key) - 1]);
  } else if (run.screen === 'title' && key === 'enter') dispatch('start');
  else if (run.screen === 'event' && ['1', '2', '3'].includes(key)) dispatch('event', String(Number(key) - 1));
  else if (run.screen === 'rest' && ['1', '2'].includes(key)) dispatch('rest', key === '1' ? 'heal' : 'upgrade');
});

function preset(name) {
  run = createRun(initialSeed);
  run.map = generateMap(run);
  run.relics = ['sundial', 'bee', 'brooch', 'pouch'];
  run.potions = ['sunshine', 'nectar'];
  run.gold = 126;
  run.hp = 61;
  run.startedAt -= 321000;
  run.stats = { turns: 9, battles: 2, gold: 96, cards: 6, blooms: 4, pruned: 3 };
  for (const id of ['prism', 'bramble', 'heliostat', 'germinate', 'flurry', 'prune']) run.deck.push(newCard(run, id));
  run.deck.find(card => card.id === 'sow').upgraded = true;
  run.visited = ['1-1', '2-1', '3-1'];
  run.lastNode = '3-1';
  run.floor = 3;
  if (name === 'shot-map') {
    run.screen = 'map';
    run.message = 'The Fern Gallery awaits. Three paths. A little room to grow.';
    return;
  }
  if (name === 'shot-reward') {
    run.screen = 'reward';
    run.reward = { gold: 42, relic: 'pouch', cards: ['dance', 'germinate', 'flurry'] };
    return;
  }
  const isBoss = name === 'shot-boss';
  const node = run.map.find(node => node.id === (isBoss ? '7-0' : '4-1'));
  node.type = isBoss ? 'boss' : 'battle';
  run.lastNode = node.id;
  run.floor = node.floor;
  run.visited.push(node.id);
  startBattle(run, node);
  const battle = run.battle;
  const ids = isBoss ? ['glassCut', 'seedbank', 'bramble', 'renewal', 'sunburst'] : ['sow', 'pollen', 'prism', 'bramble', 'heliostat'];
  for (const id of ids) if (!run.deck.some(card => card.id === id)) run.deck.push(newCard(run, id));
  battle.hand = ids.map(id => ({ ...run.deck.find(card => card.id === id) }));
  battle.discard = run.deck.filter(card => !ids.includes(card.id)).slice(0, 4).map(card => ({ ...card }));
  battle.draw = run.deck.filter(card => !battle.hand.some(hand => hand.uid === card.uid) && !battle.discard.some(discard => discard.uid === card.uid)).map(card => ({ ...card }));
  battle.exhaust = [];
  battle.energy = 2;
  battle.turn = isBoss ? 6 : 3;
  battle.player.block = 9;
  battle.player.status = { thorns: 3, regen: 2 };
  if (isBoss) {
    run.hp = 47;
    run.relics.push('lens', 'leaf');
    battle.player.status.strength = 2;
    const boss = battle.enemies[0];
    boss.hp = 55;
    boss.phase = 2;
    boss.step = 0;
    boss.status = { pollen: 6, strength: 2 };
    boss.block = 6;
    setIntent(boss);
    battle.seeds = [{ target: boss.uid, damage: 25, due: 7 }];
    battle.log = 'The crown has fallen. The Rose is in FULL BLOOM. Your Seeds will bloom next turn.';
  } else {
    battle.enemies = [createEnemy(run, 'aphid', 4), createEnemy(run, 'snail', 4)];
    const [aphid, snail] = battle.enemies;
    aphid.hp = 23;
    aphid.step = 2;
    aphid.status = { pollen: 4 };
    setIntent(aphid);
    snail.block = 8;
    snail.status = { weak: 2 };
    battle.seeds = [{ target: aphid.uid, damage: 25, due: 4 }];
    battle.log = 'A Seed is taking root. Bloom for 25 next turn. A little patience goes a long way.';
  }
}

const shot = location.hash.slice(1);
if (['shot-battle', 'shot-map', 'shot-reward', 'shot-boss'].includes(shot)) preset(shot);
window.addEventListener('hashchange', () => {
  const shot = location.hash.slice(1);
  if (['shot-battle', 'shot-map', 'shot-reward', 'shot-boss'].includes(shot)) {
    preset(shot);
    refresh();
  }
});
refresh();
