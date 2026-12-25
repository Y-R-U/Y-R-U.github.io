// Levels: the hero's, and what suits them. No three.js: Node can test it.
import { TUNE } from './tuning.js';
const F = TUNE.foes;
// how good the hero is at the whole business: mostly blows, a little of the rest. level: id -> level
export const heroLevel = level => level('striking') * 0.5 + level('warding') * 0.15 + Math.max(level('embercraft'), level('frostcraft')) * 0.2 + level('shaping') * 0.1 + level('mending') * 0.05;
export const learnRate = l => TUNE.learn.from + (TUNE.learn.to - TUNE.learn.from) * Math.min(1, (l - 1) / (TUNE.learn.by - 1));
export const fit = hero => 1 + (Math.min(hero, F.later[0]) - 1) * F.rise + Math.max(0, hero - F.later[0]) * F.later[1];
// what a blow on somebody of this level teaches, against somebody who suits the hero
export const worth = (hero, level) => hero < TUNE.camps.grow || !(level > 0) ? 1 : Math.min(TUNE.learn.best, Math.max(TUNE.learn.least, 1 + TUNE.learn.brave * (level - fit(hero))));
export const count = (M, beaten) => Math.min(M.most ?? 99, M.start + Math.floor(beaten / M.each));
export const levelFor = (hero, floor, r) => Math.max(1, hero < 3 ? 1 : floor, Math.round(fit(hero) + r * 2 - 1));
