import { CARDS, getCard } from './cards.js';
import { addRelic, choose, earnGold, heal, newCard, random, RELICS, shuffle } from './state.js';
import { attackAmount, createEnemy, encounter, setIntent, updatePhase } from './enemies.js';

export const living = run => run.battle.enemies.filter(enemy => enemy.hp > 0);

export function draw(run, amount) {
  const battle = run.battle;
  for (let index = 0; index < amount && battle.hand.length < 10; index++) {
    if (!battle.draw.length) {
      battle.draw = shuffle(run, battle.discard);
      battle.discard = [];
    }
    if (battle.draw.length) battle.hand.push(battle.draw.pop());
  }
}

export function flash(run, target, text, kind = 'damage') {
  run.battle.fx.push({ target: typeof target === 'string' ? target : target.uid, text, kind, key: ++run.serial });
  run.battle.fx = run.battle.fx.slice(-12);
}

export function addStatus(run, target, status, amount) {
  const bonus = status === 'pollen' && target !== run.battle.player && run.relics.includes('bee') ? 1 : 0;
  target.status[status] = (target.status[status] || 0) + amount + bonus;
}

export function damage(run, target, amount, direct = false) {
  const isPlayer = target === run.battle.player;
  const absorbed = direct ? 0 : Math.min(target.block, amount);
  target.block -= absorbed;
  const lost = Math.max(0, amount - absorbed);
  if (isPlayer) run.hp = Math.max(0, run.hp - lost);
  else target.hp = Math.max(0, target.hp - lost);
  flash(run, isPlayer ? 'player' : target, lost ? `−${lost}` : 'BLOCK', lost ? 'damage' : 'block');
  if (!isPlayer && updatePhase(target)) {
    run.battle.log = 'The Rose sheds its crown. Phase II: a furious flowering.';
    flash(run, target, 'FULL BLOOM', 'bloom');
  }
  return lost;
}

function attack(run, actor, target, amount) {
  if (actor === run.battle.player ? run.hp <= 0 : actor.hp <= 0) return;
  damage(run, target, attackAmount(actor, target, amount));
  if (target.status.thorns && (target === run.battle.player ? run.hp > 0 : target.hp > 0)) damage(run, actor, target.status.thorns, true);
}

function tickStatus(run, target) {
  if (target.status.pollen) {
    damage(run, target, target.status.pollen, true);
    target.status.pollen--;
  }
  if ((target === run.battle.player ? run.hp : target.hp) <= 0) return;
  if (target.status.sunscorch) {
    damage(run, target, target.status.sunscorch * 2, true);
    target.status.sunscorch--;
  }
  if ((target === run.battle.player ? run.hp : target.hp) <= 0) return;
  if (target.status.regen) {
    if (target === run.battle.player) heal(run, target.status.regen);
    else target.hp = Math.min(target.maxHp, target.hp + target.status.regen);
    target.status.regen--;
  }
}

function ageStatus(target) {
  for (const status of ['weak', 'vulnerable']) {
    if (target.status[status]) target.status[status]--;
  }
}

export function startBattle(run, node) {
  run.screen = 'battle';
  run.battle = {
    node, turn: 1, phase: 'player', maxEnergy: 3, energy: 3,
    player: { uid: 'player', block: 0, status: {} },
    enemies: encounter(run, node), hand: [], draw: shuffle(run, run.deck.map(card => ({ ...card }))),
    discard: [], exhaust: [], seeds: [], powers: {}, selected: null, targetIndex: 0,
    log: 'A fresh patch of trouble. Read their intentions, then make your move.', fx: [],
  };
  if (run.relics.includes('sundial')) run.battle.energy++;
  if (run.relics.includes('brooch')) run.battle.player.status.thorns = 3;
  if (run.relics.includes('lens')) run.battle.player.status.strength = 2;
  draw(run, 5 + Number(run.relics.includes('fern')));
}

function exhaustCard(run, card) {
  run.battle.exhaust.push(card);
  run.stats.pruned++;
  if (run.relics.includes('leaf')) run.battle.player.block += 4;
}

function plant(run, target, amount) {
  run.battle.seeds.push({ target: target.uid, damage: amount + (run.relics.includes('pouch') ? 5 : 0), due: run.battle.turn + 1 });
  flash(run, target, 'SEEDED', 'bloom');
}

export function bloom(run, all = false) {
  const battle = run.battle;
  const ready = battle.seeds.filter(seed => all || seed.due <= battle.turn);
  battle.seeds = battle.seeds.filter(seed => !ready.includes(seed));
  for (const seed of ready) {
    const target = living(run).find(enemy => enemy.uid === seed.target) || living(run)[0];
    if (target) {
      damage(run, target, seed.damage, true);
      flash(run, target, 'BLOOM!', 'bloom');
      run.stats.blooms++;
    }
  }
}

function applyEffect(run, effect, target) {
  const battle = run.battle;
  const player = battle.player;
  const amount = effect.value;
  switch (effect.op) {
    case 'damage':
      for (let hit = 0; hit < (effect.hits || 1) && target.hp > 0; hit++) attack(run, player, target, amount);
      break;
    case 'damageAll': living(run).forEach(enemy => attack(run, player, enemy, amount)); break;
    case 'blockDamage': attack(run, player, target, amount + player.block); break;
    case 'block': player.block += amount; flash(run, 'player', `+${amount}`, 'block'); break;
    case 'energy': battle.energy += amount; break;
    case 'draw': draw(run, amount); break;
    case 'heal': flash(run, 'player', `+${heal(run, amount)}`, 'heal'); break;
    case 'status': addStatus(run, target, effect.status, amount); break;
    case 'selfStatus': addStatus(run, player, effect.status, amount); break;
    case 'seed': plant(run, target, amount); break;
    case 'seedAll': living(run).forEach(enemy => plant(run, enemy, amount)); break;
    case 'bloom': bloom(run, true); break;
    case 'prune': if (battle.hand.length) exhaustCard(run, battle.hand.shift()); break;
    case 'doublePollen': target.status.pollen = (target.status.pollen || 0) * 2; break;
    case 'power': battle.powers[effect.power] = (battle.powers[effect.power] || 0) + amount; break;
  }
}

export function playCard(run, uid, targetUid) {
  if (run.screen !== 'battle' || run.battle.phase !== 'player') return false;
  const battle = run.battle;
  const index = battle.hand.findIndex(card => card.uid === uid);
  if (index < 0) return false;
  const instance = battle.hand[index];
  const card = getCard(instance);
  const target = living(run).find(enemy => enemy.uid === targetUid);
  if (card.cost > battle.energy || (card.target && !target)) return false;
  battle.fx = [];
  battle.energy -= card.cost;
  battle.hand.splice(index, 1);
  battle.selected = null;
  battle.log = `${card.name}. ${card.text}`;
  for (const effect of card.effects) applyEffect(run, effect, target);
  if (card.exhaust || card.type === 'power') exhaustCard(run, instance);
  else battle.discard.push(instance);
  if (card.type === 'skill' && battle.powers.pollen) {
    living(run).forEach(enemy => addStatus(run, enemy, 'pollen', battle.powers.pollen));
  }
  checkEnd(run);
  return true;
}

export function rewardOptions(run, count = 3, elite = false) {
  const result = [];
  while (result.length < count) {
    const roll = random(run);
    const rarity = roll < (elite ? 0.28 : 0.13) ? 'rare' : roll < 0.6 ? 'uncommon' : 'common';
    const pool = Object.values(CARDS).filter(card => card.rarity === rarity && !result.includes(card.id));
    result.push(choose(run, pool).id);
  }
  return result;
}

export function checkEnd(run) {
  if (run.hp <= 0) {
    run.screen = 'lose';
    run.finishedAt = Date.now();
    run.battle.phase = 'lost';
    return true;
  }
  if (living(run).length) return false;
  if (run.battle.phase === 'won') return true;
  run.battle.phase = 'won';
  run.stats.battles++;
  const elite = run.battle.node.type === 'elite';
  const gold = (elite ? 42 : 25) + Math.floor(random(run) * 10) + (run.relics.includes('trowel') ? 15 : 0);
  earnGold(run, gold);
  if (run.relics.includes('watering')) heal(run, 4);
  const relic = elite ? choose(run, Object.keys(RELICS).filter(id => !run.relics.includes(id))) : null;
  addRelic(run, relic);
  run.reward = { gold, relic, cards: rewardOptions(run, 3, elite) };
  if (run.battle.node.type === 'boss') {
    run.screen = 'win';
    run.finishedAt = Date.now();
  } else run.screen = 'reward';
  return true;
}

export function endTurn(run) {
  if (run.screen !== 'battle' || run.battle.phase !== 'player') return false;
  const battle = run.battle;
  battle.fx = [];
  battle.selected = null;
  battle.phase = 'enemies';
  battle.discard.push(...battle.hand);
  battle.hand = [];
  ageStatus(battle.player);
  for (const enemy of living(run)) enemy.block = 0;
  const notes = [];
  for (const enemy of [...living(run)]) {
    tickStatus(run, enemy);
    if (checkEnd(run)) return true;
    if (enemy.hp <= 0) continue;
    const intent = enemy.intent;
    if (intent.kind === 'attack') {
      for (let hit = 0; hit < intent.hits && enemy.hp > 0 && run.hp > 0; hit++) attack(run, enemy, battle.player, intent.damage);
      notes.push(`${enemy.name} attacked`);
    }
    if (intent.kind === 'defend' || intent.kind === 'buff') {
      enemy.block += intent.block || 0;
      enemy.status.strength = (enemy.status.strength || 0) + (intent.strength || 0);
      notes.push(`${enemy.name} ${intent.kind === 'defend' ? 'braced' : 'grew stronger'}`);
    }
    if (intent.kind === 'debuff') {
      if (intent.damage) attack(run, enemy, battle.player, intent.damage);
      addStatus(run, battle.player, intent.status, intent.amount);
      notes.push(`${enemy.name} applied ${intent.status}`);
    }
    if (intent.kind === 'split') {
      if (living(run).length < 3) battle.enemies.push(createEnemy(run, 'aphid', run.floor, true));
      enemy.block += 4;
      notes.push('A Splitpod sprouted a Jade Nymph');
    }
    ageStatus(enemy);
    enemy.step++;
    setIntent(enemy);
    if (checkEnd(run)) return true;
  }
  run.stats.turns++;
  battle.turn++;
  battle.player.block = battle.powers.block || 0;
  battle.energy = battle.maxEnergy + (battle.powers.energy || 0);
  tickStatus(run, battle.player);
  if (checkEnd(run)) return true;
  bloom(run);
  if (checkEnd(run)) return true;
  draw(run, 5 + Number(run.relics.includes('fern')));
  battle.phase = 'player';
  battle.log = `${notes.join(' · ')}. Your garden, your move.`;
  return true;
}

export function usePotion(run, index) {
  if (run.screen !== 'battle' || run.battle.phase !== 'player' || !run.potions[index]) return false;
  run.battle.fx = [];
  const [id] = run.potions.splice(index, 1);
  if (id === 'nectar') {
    const restored = heal(run, 18);
    flash(run, 'player', `+${restored}`, 'heal');
    run.battle.log = `Nectar Tonic restored ${restored} HP.`;
  }
  if (id === 'sunshine') {
    run.battle.energy += 2;
    run.battle.log = 'Bottled Noon: +2 Sunlight. Make it count.';
  }
  if (id === 'spores') {
    living(run).forEach(enemy => addStatus(run, enemy, 'pollen', 7));
    run.battle.log = 'Pollen Perfume: every enemy gets 7 Pollen.';
  }
  return true;
}
