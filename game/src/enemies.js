import { choose } from './state.js';

const attack = (damage, hits = 1) => ({ kind: 'attack', damage, hits });
const defend = (block, strength = 0) => ({ kind: 'defend', block, strength });
const debuff = (status, amount, damage = 0) => ({ kind: 'debuff', status, amount, damage });
const buff = (strength, block = 0) => ({ kind: 'buff', strength, block });

export const ENEMIES = {
  aphid: { name: 'Jade Aphid', hp: 28, art: 'aphid', patterns: [attack(7), debuff('weak', 1), attack(8)] },
  snail: { name: 'Porcelain Snail', hp: 35, art: 'snail', patterns: [defend(7), attack(9), attack(5)] },
  wasp: { name: 'Needlewing', hp: 30, art: 'wasp', patterns: [attack(3, 2), buff(2), attack(4, 2)] },
  mite: { name: 'Velvet Mite', hp: 29, art: 'mite', patterns: [debuff('vulnerable', 2), attack(8), defend(5)] },
  cutting: { name: 'Runaway Cutting', hp: 32, art: 'cutting', patterns: [buff(2, 4), attack(7), attack(4, 2)] },
  inkcap: { name: 'Inkcap Usher', hp: 34, art: 'inkcap', patterns: [debuff('pollen', 3), attack(7), defend(6)] },
  splitpod: { name: 'Splitpod', hp: 36, art: 'splitpod', patterns: [attack(6), { kind: 'split' }, attack(8)] },
  sentinel: { name: 'Topiary Sentinel', hp: 70, art: 'sentinel', elite: true, patterns: [defend(10, 1), attack(6, 2), debuff('weak', 2, 5), attack(14)] },
  orchid: { name: 'Orchid Duelist', hp: 66, art: 'orchid', elite: true, patterns: [attack(4, 3), debuff('vulnerable', 2), buff(3, 8), attack(16)] },
  boss: { name: 'The Crownless Rose', hp: 164, art: 'boss', boss: true, patterns: [attack(14), debuff('pollen', 3), attack(7, 2), defend(12, 2)], phaseTwo: [attack(6, 3), buff(2, 8), debuff('weak', 1, 9), attack(19)] },
};

export function createEnemy(run, id, floor, tiny = false) {
  const definition = ENEMIES[id];
  const scaling = definition.boss ? 0 : Math.max(0, floor - 1);
  const maxHp = tiny ? 12 : definition.hp + scaling * (definition.elite ? 3 : 2);
  const enemy = {
    uid: `e${++run.serial}`, id, name: tiny ? 'Jade Nymph' : definition.name,
    maxHp, hp: maxHp, block: 0, status: {}, step: 0, phase: 1,
    scaling: Math.floor(scaling / 3), tiny, elite: !!definition.elite, intent: null,
  };
  setIntent(enemy);
  return enemy;
}

export function setIntent(enemy) {
  const definition = ENEMIES[enemy.id];
  const pattern = enemy.phase === 2 ? definition.phaseTwo : definition.patterns;
  enemy.intent = { ...pattern[enemy.step % pattern.length] };
  if (enemy.intent.damage) enemy.intent.damage += enemy.scaling;
}

export function updatePhase(enemy) {
  if (enemy.id === 'boss' && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase = 2;
    enemy.step = 0;
    setIntent(enemy);
    return true;
  }
  return false;
}

export function encounter(run, node) {
  if (node.type === 'boss') return [createEnemy(run, 'boss', 7)];
  if (node.type === 'elite') return [createEnemy(run, choose(run, ['sentinel', 'orchid']), node.floor)];
  const groups = node.floor < 3
    ? [['aphid', 'snail'], ['wasp', 'aphid'], ['cutting', 'mite']]
    : [['inkcap', 'mite'], ['splitpod', 'aphid'], ['wasp', 'cutting'], ['snail', 'mite']];
  return choose(run, groups).map(id => createEnemy(run, id, node.floor));
}

export function attackAmount(actor, target, base) {
  let damage = base + (actor.status.strength || 0);
  if (actor.status.weak) damage = Math.floor(damage * 0.75);
  if (target.status.vulnerable) damage = Math.floor(damage * 1.5);
  return Math.max(0, damage);
}

export function intentText(enemy, player) {
  const intent = enemy.intent;
  if (intent.kind === 'attack') return `${attackAmount(enemy, player, intent.damage)}${intent.hits > 1 ? ` × ${intent.hits}` : ''}`;
  if (intent.kind === 'defend') return `${intent.block} Block`;
  if (intent.kind === 'buff') return `+${intent.strength} Strength`;
  if (intent.kind === 'debuff') return `${intent.damage ? `${attackAmount(enemy, player, intent.damage)} + ` : ''}${intent.amount} ${intent.status}`;
  return 'Split & sprout';
}
