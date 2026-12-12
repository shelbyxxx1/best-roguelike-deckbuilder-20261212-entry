const effect = (op, value, extra = {}) => ({ op, value, ...extra });

function card(id, name, cost, type, rarity, target, icon, text, plusText, effects, upgradedEffects, extra = {}) {
  return { id, name, cost, type, rarity, target, icon, text, plusText, effects, upgradedEffects, ...extra };
}

export const CARDS = Object.fromEntries([
  card('snip', 'Snip, Snip', 1, 'attack', 'common', true, 'shears', 'Deal 7 damage.', 'Deal 10 damage.', [effect('damage', 7)], [effect('damage', 10)]),
  card('shelter', 'Leaf Shelter', 1, 'skill', 'common', false, 'shield', 'Gain 7 Block.', 'Gain 10 Block.', [effect('block', 7)], [effect('block', 10)]),
  card('sow', 'Sow Tomorrow', 1, 'skill', 'common', true, 'seed', 'Plant a Seed. Next turn, Bloom for 14 damage.', 'Plant a Seed. Next turn, Bloom for 20 damage.', [effect('seed', 14)], [effect('seed', 20)]),
  card('pollen', 'Pollen Puff', 1, 'skill', 'common', true, 'pollen', 'Apply 4 Pollen. It deals damage each turn.', 'Apply 6 Pollen. It deals damage each turn.', [effect('status', 4, { status: 'pollen' })], [effect('status', 6, { status: 'pollen' })]),
  card('sunSip', 'Sip of Sun', 0, 'skill', 'common', false, 'sun', 'Gain 1 Sunlight. Draw 1 card. Exhaust.', 'Gain 2 Sunlight. Draw 1 card. Exhaust.', [effect('energy', 1), effect('draw', 1)], [effect('energy', 2), effect('draw', 1)], { exhaust: true }),
  card('briar', 'Briar & Bear It', 1, 'attack', 'common', true, 'thorns', 'Deal 5 damage. Gain 5 Block.', 'Deal 8 damage. Gain 8 Block.', [effect('damage', 5), effect('block', 5)], [effect('damage', 8), effect('block', 8)]),
  card('flurry', 'Petal Flurry', 1, 'attack', 'uncommon', true, 'petal', 'Deal 3 damage three times.', 'Deal 4 damage three times.', [effect('damage', 3, { hits: 3 })], [effect('damage', 4, { hits: 3 })]),
  card('glassCut', 'Cut Glass', 2, 'attack', 'uncommon', true, 'prism', 'Deal 17 damage. Apply 2 Vulnerable.', 'Deal 23 damage. Apply 3 Vulnerable.', [effect('damage', 17), effect('status', 2, { status: 'vulnerable' })], [effect('damage', 23), effect('status', 3, { status: 'vulnerable' })]),
  card('nettle', 'Stinging Nettle', 1, 'attack', 'common', true, 'leaf', 'Deal 6 damage. Apply 3 Pollen.', 'Deal 9 damage. Apply 4 Pollen.', [effect('damage', 6), effect('status', 3, { status: 'pollen' })], [effect('damage', 9), effect('status', 4, { status: 'pollen' })]),
  card('sunburst', 'Sunburst', 2, 'attack', 'uncommon', false, 'sun', 'Deal 12 damage to ALL enemies.', 'Deal 16 damage to ALL enemies.', [effect('damageAll', 12)], [effect('damageAll', 16)]),
  card('canopy', 'Canopy', 1, 'skill', 'common', false, 'fern', 'Gain 11 Block.', 'Gain 15 Block.', [effect('block', 11)], [effect('block', 15)]),
  card('bramble', 'Bramble Guard', 1, 'skill', 'uncommon', false, 'shield', 'Gain 7 Block and 3 Thorns.', 'Gain 10 Block and 4 Thorns.', [effect('block', 7), effect('selfStatus', 3, { status: 'thorns' })], [effect('block', 10), effect('selfStatus', 4, { status: 'thorns' })]),
  card('dew', 'Morning Dew', 0, 'skill', 'uncommon', false, 'dew', 'Restore 4 HP. Exhaust.', 'Restore 7 HP. Exhaust.', [effect('heal', 4)], [effect('heal', 7)], { exhaust: true }),
  card('prune', 'A Good Pruning', 0, 'skill', 'common', false, 'prune', 'Exhaust your leftmost other card. Draw 2. Gain 4 Block.', 'Exhaust your leftmost other card. Draw 2. Gain 7 Block.', [effect('prune', 1), effect('draw', 2), effect('block', 4)], [effect('prune', 1), effect('draw', 2), effect('block', 7)]),
  card('compost', 'Compost Heap', 1, 'skill', 'uncommon', false, 'prune', 'Exhaust your leftmost other card. Gain 2 Sunlight. Draw 1.', 'Exhaust your leftmost other card. Gain 3 Sunlight. Draw 1.', [effect('prune', 1), effect('energy', 2), effect('draw', 1)], [effect('prune', 1), effect('energy', 3), effect('draw', 1)]),
  card('germinate', 'Germination', 1, 'skill', 'uncommon', false, 'seed', 'Plant a Seed on ALL enemies. Bloom for 10 next turn.', 'Plant a Seed on ALL enemies. Bloom for 15 next turn.', [effect('seedAll', 10)], [effect('seedAll', 15)]),
  card('deadhead', 'Early Bloom', 0, 'skill', 'uncommon', false, 'petal', 'Bloom all planted Seeds now. Draw 1 card.', 'Bloom all planted Seeds now. Draw 2 cards.', [effect('bloom', 0), effect('draw', 1)], [effect('bloom', 0), effect('draw', 2)]),
  card('wildGrowth', 'Wild Growth', 1, 'skill', 'common', true, 'fern', 'Plant a Seed. Bloom for 12 next turn. Draw 1.', 'Plant a Seed. Bloom for 18 next turn. Draw 1.', [effect('seed', 12), effect('draw', 1)], [effect('seed', 18), effect('draw', 1)]),
  card('marigold', 'Marigold Heart', 2, 'skill', 'uncommon', false, 'petal', 'Gain 3 Strength and 3 Regen.', 'Gain 4 Strength and 4 Regen.', [effect('selfStatus', 3, { status: 'strength' }), effect('selfStatus', 3, { status: 'regen' })], [effect('selfStatus', 4, { status: 'strength' }), effect('selfStatus', 4, { status: 'regen' })]),
  card('summer', 'High Summer', 3, 'attack', 'rare', true, 'sun', 'Deal 28 damage. Gain 1 Sunlight.', 'Deal 36 damage. Gain 2 Sunlight.', [effect('damage', 28), effect('energy', 1)], [effect('damage', 36), effect('energy', 2)]),
  card('greenhouse', 'Evergreen', 2, 'power', 'rare', false, 'fern', 'At the start of each turn, gain 4 Block.', 'At the start of each turn, gain 6 Block.', [effect('power', 4, { power: 'block' })], [effect('power', 6, { power: 'block' })]),
  card('heliostat', 'Heliotropism', 2, 'power', 'rare', false, 'sun', 'Gain 1 extra Sunlight each turn. Draw 1 now.', 'Costs 1. Gain 1 extra Sunlight each turn. Draw 1 now.', [effect('power', 1, { power: 'energy' }), effect('draw', 1)], [effect('power', 1, { power: 'energy' }), effect('draw', 1)], { plusCost: 1 }),
  card('dance', 'Pollinator Waltz', 1, 'power', 'rare', false, 'pollen', 'After playing a Skill, apply 1 Pollen to ALL enemies.', 'After playing a Skill, apply 2 Pollen to ALL enemies.', [effect('power', 1, { power: 'pollen' })], [effect('power', 2, { power: 'pollen' })]),
  card('crown', 'Crown of Thorns', 2, 'power', 'rare', false, 'thorns', 'Gain 7 Thorns for this battle.', 'Gain 10 Thorns for this battle.', [effect('selfStatus', 7, { status: 'thorns' })], [effect('selfStatus', 10, { status: 'thorns' })]),
  card('rootbound', 'Rootbound', 1, 'attack', 'uncommon', true, 'shield', 'Deal 4 damage plus your current Block.', 'Deal 8 damage plus your current Block.', [effect('blockDamage', 4)], [effect('blockDamage', 8)]),
  card('overgrowth', 'Overgrowth', 2, 'skill', 'rare', true, 'pollen', 'Apply 2 Pollen, then double the target’s Pollen.', 'Apply 4 Pollen, then double the target’s Pollen.', [effect('status', 2, { status: 'pollen' }), effect('doublePollen', 0)], [effect('status', 4, { status: 'pollen' }), effect('doublePollen', 0)]),
  card('prism', 'Roseglass Ray', 1, 'attack', 'uncommon', true, 'prism', 'Deal 10 damage. Apply 2 Sunscorch.', 'Deal 14 damage. Apply 3 Sunscorch.', [effect('damage', 10), effect('status', 2, { status: 'sunscorch' })], [effect('damage', 14), effect('status', 3, { status: 'sunscorch' })]),
  card('renewal', 'Second Spring', 2, 'skill', 'rare', false, 'dew', 'Restore 10 HP. Gain 3 Regen. Exhaust.', 'Restore 14 HP. Gain 4 Regen. Exhaust.', [effect('heal', 10), effect('selfStatus', 3, { status: 'regen' })], [effect('heal', 14), effect('selfStatus', 4, { status: 'regen' })], { exhaust: true }),
  card('leafstorm', 'Leafstorm', 0, 'attack', 'common', false, 'leaf', 'Deal 4 damage to ALL enemies. Exhaust.', 'Deal 7 damage to ALL enemies. Exhaust.', [effect('damageAll', 4)], [effect('damageAll', 7)], { exhaust: true }),
  card('seedbank', 'Heirloom', 1, 'skill', 'uncommon', true, 'seed', 'Plant a Seed. Bloom for 22 next turn. Exhaust.', 'Plant a Seed. Bloom for 30 next turn. Exhaust.', [effect('seed', 22)], [effect('seed', 30)], { exhaust: true }),
  card('noon', 'Bottled Solstice', 2, 'skill', 'rare', false, 'sun', 'Gain 4 Sunlight. Draw 2 cards. Exhaust.', 'Gain 5 Sunlight. Draw 3 cards. Exhaust.', [effect('energy', 4), effect('draw', 2)], [effect('energy', 5), effect('draw', 3)], { exhaust: true }),
].map(definition => [definition.id, definition]));

export const STARTER = ['snip', 'snip', 'snip', 'snip', 'shelter', 'shelter', 'shelter', 'sow', 'pollen', 'sunSip'];

export function getCard(instance) {
  const definition = CARDS[instance.id];
  return {
    ...definition, ...instance,
    name: definition.name + (instance.upgraded ? ' +' : ''),
    cost: instance.upgraded ? (definition.plusCost ?? definition.cost) : definition.cost,
    text: instance.upgraded ? definition.plusText : definition.text,
    effects: instance.upgraded ? definition.upgradedEffects : definition.effects,
  };
}
