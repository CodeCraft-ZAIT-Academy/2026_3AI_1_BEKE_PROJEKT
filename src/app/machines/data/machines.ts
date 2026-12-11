import { Machine } from '../models/machine';

export const MACHINES: Machine[] = [
  {
    id: 1,
    name: 'Ovocná klasika',
    theme: 'Tradičný automat s ovocím a sedmičkami.',
    symbols: ['🍒', '🍋', '🍊', '🍉', '🔔', '7️⃣'],
    minBet: 1,
    maxBet: 20,
    volatility: 'low',
  },
  {
    id: 2,
    name: 'Zlatý faraón',
    theme: 'Poklady starovekého Egypta.',
    symbols: ['🐍', '🦂', '🏺', '👁️', '🪲', '👑'],
    minBet: 2,
    maxBet: 50,
    volatility: 'medium',
  },
  {
    id: 3,
    name: 'Diamantová baňa',
    theme: 'Kopanie drahokamov pre odvážnych.',
    symbols: ['⛏️', '🪨', '💰', '💎', '🔶', '🔷'],
    minBet: 5,
    maxBet: 100,
    volatility: 'high',
  },
  {
    id: 4,
    name: 'Vesmírna jazda',
    theme: 'Let medzi planétami a hviezdami.',
    symbols: ['🚀', '🪐', '🌙', '⭐', '👽', '☄️'],
    minBet: 1,
    maxBet: 30,
    volatility: 'medium',
  },
];
