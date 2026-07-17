// games/index.js — registry of playable games. GameManager looks games up here.
// This repo ships one U.S. History Unit 1 game: Jamestown 1607 — Survive the
// Starving Time.

import usJamestown1607 from './usJamestown1607.js';

export const GAMES = {
  [usJamestown1607.id]: usJamestown1607,
};

export function getGame(id) {
  return GAMES[id] || null;
}
