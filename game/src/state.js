import { STARTER } from './cards.js';

export const STATUS = {
  pollen: { name: 'Pollen', symbol: '✿', text: 'At turn start, take this much damage ignoring Block. Then lose 1 Pollen.' },
  sunscorch: { name: 'Sunscorch', symbol: '☀', text: 'At turn start, take 2 damage per stack ignoring Block. Then lose 1 stack.' },
  vulnerable: { name: 'Vulnerable', symbol: '◇', text: 'Take 50% more attack damage. Decreases after acting.' },
  weak: { name: 'Weak', symbol: '〰', text: 'Deal 25% less attack damage. Decreases after acting.' },
  strength: { name: 'Strength', symbol: '↑', text: 'Each attack hit deals this much extra damage.' },
  regen: { name: 'Regen', symbol: '♥', text: 'Heal this much at turn start, then lose 1 Regen.' },
  thorns: { name: 'Thorns', symbol: '♠', text: 'Reflect this much damage whenever an enemy attacks, even if you Block it.' },
};

export const RELICS = {
  sundial: { name: 'Pocket Sundial', icon: 'sun', text: 'Begin each battle with 1 extra Sunlight.' },
  watering: { name: 'Endless Watering Can', icon: 'dew', text: 'Heal 4 HP after every victory.' },
  bee: { name: 'Amber Bee', icon: 'pollen', text: 'Whenever you apply Pollen, apply 1 extra stack.' },
  brooch: { name: 'Briar Brooch', icon: 'thorns', text: 'Begin each battle with 3 Thorns.' },
  pouch: { name: 'Heirloom Seeds', icon: 'seed', text: 'Every Seed blooms for 5 extra damage.' },
  leaf: { name: 'Copper Leaf', icon: 'leaf', text: 'Gain 4 Block whenever you exhaust a card.' },
  fern: { name: 'Pressed Fern', icon: 'fern', text: 'Draw 1 extra card at the start of every turn.' },
  lens: { name: 'Roseglass Lens', icon: 'prism', text: 'Begin every battle with 2 Strength.' },
  trowel: { name: 'Golden Trowel', icon: 'prune', text: 'Earn 15 extra gold after every battle.' },
};

export const POTIONS = {
  nectar: { name: 'Nectar Tonic', icon: 'dew', text: 'Restore 18 HP. Use during battle.' },
  sunshine: { name: 'Bottled Noon', icon: 'sun', text: 'Gain 2 Sunlight. Use during battle.' },
  spores: { name: 'Pollen Perfume', icon: 'pollen', text: 'Apply 7 Pollen to every enemy. Use during battle.' },
};

export function hashSeed(seed) {
  let hash = 2166136261;
  for (const character of String(seed)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function random(run) {
  run.rng = (run.rng + 0x6d2b79f5) >>> 0;
  let value = run.rng;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

export const choose = (run, values) => values[Math.floor(random(run) * values.length)];

export function shuffle(run, values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random(run) * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function newCard(run, id, upgraded = false) {
  return { id, upgraded, uid: `c${++run.serial}` };
}

export function createRun(seed = 'SUNROOM-27') {
  const normalizedSeed = String(seed).slice(0, 48) || 'SUNROOM-27';
  const run = {
    seed: normalizedSeed, rng: hashSeed(normalizedSeed), serial: 0,
    screen: 'title', floor: 0, hp: 80, maxHp: 80, gold: 70,
    deck: [], relics: ['sundial'], potions: ['nectar'], map: [], visited: [],
    lastNode: null, battle: null, reward: null, shop: null, event: null,
    modal: null, message: '', startedAt: Date.now(), finishedAt: null,
    stats: { turns: 0, battles: 0, gold: 0, cards: 0, blooms: 0, pruned: 0 },
  };
  run.deck = STARTER.map(id => newCard(run, id));
  return run;
}

export function heal(run, amount) {
  const restored = Math.min(amount, run.maxHp - run.hp);
  run.hp += restored;
  return restored;
}

export function earnGold(run, amount) {
  run.gold += amount;
  run.stats.gold += amount;
}

export function addRelic(run, id) {
  if (id && !run.relics.includes(id)) run.relics.push(id);
}

export function duration(run) {
  const seconds = Math.max(0, Math.floor(((run.finishedAt || Date.now()) - run.startedAt) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
