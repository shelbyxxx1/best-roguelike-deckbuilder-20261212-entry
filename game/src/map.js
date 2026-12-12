import { choose } from './state.js';

export const NODE_TYPES = {
  battle: { name: 'Wild encounter', short: 'Battle', icon: 'swords', detail: 'Outwit the greenhouse’s unruly residents.' },
  elite: { name: 'Overgrown guardian', short: 'Elite', icon: 'thorns', detail: 'A tougher battle. A guaranteed relic.' },
  rest: { name: 'Potting bench', short: 'Rest', icon: 'dew', detail: 'Restore 30% HP or upgrade a card.' },
  shop: { name: 'Seed stall', short: 'Shop', icon: 'seed', detail: 'Buy cards, a relic, a potion, or remove a card.' },
  event: { name: 'Mystery bloom', short: 'Event', icon: 'petal', detail: 'A curious discovery. Every choice has roots.' },
  boss: { name: 'The Crownless Rose', short: 'Boss', icon: 'crown', detail: 'The heart of the glasshouse. Finish the circuit.' },
};

export function generateMap(run) {
  const schedule = [
    ['battle', 'battle', 'battle'],
    ['event', 'rest', 'battle'],
    ['elite', 'battle', 'shop'],
    ['rest', 'event', 'battle'],
    ['battle', 'elite', 'event'],
    ['rest', 'shop', 'rest'],
    ['boss'],
  ];
  const nodes = [];
  for (let row = 0; row < 7; row++) {
    const shift = row > 0 && row < 6 ? choose(run, [0, 1, 2]) : 0;
    schedule[row].forEach((unused, lane) => {
      const type = schedule[row][(lane + shift) % schedule[row].length];
      nodes.push({ id: `${row + 1}-${lane}`, floor: row + 1, lane: row === 6 ? 1 : lane, type, next: [] });
    });
  }
  for (const node of nodes) {
    node.next = nodes.filter(next => next.floor === node.floor + 1 && (next.type === 'boss' || Math.abs(next.lane - node.lane) <= 1)).map(next => next.id);
  }
  return nodes;
}

export function availableNodes(run) {
  const previous = run.map.find(node => node.id === run.lastNode);
  return run.map.filter(node => previous ? previous.next.includes(node.id) : node.floor === 1);
}

export const nodePosition = node => ({ x: 80 + (node.floor - 1) * 160, y: 50 + node.lane * 106 });
