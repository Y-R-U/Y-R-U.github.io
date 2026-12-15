import { FINAL } from './choroch.js';

// Titles. One is worn at a time and only the worn one's bonus counts, so collecting them never bends the curve.
// how(m) unlocks it from the meta (achievements); secret titles come from js/data/secrets.js instead.
const T = {}, t = (id, name, text, mods, o = {}) => { T[id] = { id, name, text, mods: () => mods, ...o }; };
const lt = (z, id, name, text, mods) => t(id, name, text, mods, { how: (m) => !!m.cleared[z], why: `Beat the lieutenant of Dimension ${z}` });

// ---- from secrets ----
t('weaver', 'Weaver', '+4% life', [{ s: 'maxHp', inc: 0.04 }], { secret: 'd1tapestry' });
t('dryCleaned', 'Dry Cleaned', '+4 armour', [{ s: 'armour', add: 4 }], { secret: 'd2shirt' });
t('headliner', 'Headliner', '+8% critical damage', [{ s: 'critMul', add: 0.08 }], { secret: 'd3sign' });
t('greenFingers', 'Green Fingers', '+0.3 life a second in your light', [{ s: 'domRegen', add: 0.3 }], { secret: 'd4gnome' });
t('clockedIn', 'Clocked In', '+3% attack speed', [{ s: 'atkSpeed', inc: 0.03 }], { secret: 'd6card' });
t('saintOfNothing', 'Saint of Nothing', '+6% skill power', [{ s: 'skill', inc: 0.06 }], { secret: 'd7glass' });
t('fortunate', 'Fortunate', '+3% luck', [{ s: 'luck', add: 0.03 }], { secret: 'd8fortune' });
t('rightWayUp', 'Right Way Up', '+4% move speed', [{ s: 'speed', inc: 0.04 }], { secret: 'd9plant' });
t('unfolded', 'Unfolded', '+4% spirit from kills', [{ s: 'spirit', inc: 0.04 }], { secret: 'd10crane' });
t('heirApparent', 'Heir Apparent', '+5% damage, +5% life', [{ s: 'dmg', inc: 0.05 }, { s: 'maxHp', inc: 0.05 }], { secret: 'd10chair' });
t('persistent', 'Persistent', '+5% experience', [{ s: 'xp', inc: 0.05 }], { secret: 'mLogo' });
// ---- from secret mini-bosses ----
t('debtFree', 'Debt-Free', '+6% coins', [{ s: 'coin', inc: 0.06 }], { secret: 'd1demand' });
t('onTheList', 'On the List', '+2% critical chance', [{ s: 'crit', add: 0.02 }], { secret: 'd3coffin' });
t('passenger', 'Passenger', 'Dash recovers 5% faster', [{ s: 'dashCd', inc: -0.05 }], { secret: 'd5board' });
t('lightsOut', 'Lights Out', '+0.4 m aura', [{ s: 'aura', add: 0.4 }], { secret: 'd7chair' });
t('ringTheBell', 'Ring the Bell', '+8% knockback, +2% damage', [{ s: 'knock', inc: 0.08 }, { s: 'dmg', inc: 0.02 }], { secret: 'd8bell' });
t('approved', 'Approved', 'Take 3% less damage', [{ s: 'taken', more: 0.97 }], { secret: 'd9stamp' });
// ---- lieutenants ----
lt(1, 'evictor', 'Evictor', '+3% damage', [{ s: 'dmg', inc: 0.03 }]);
lt(2, 'diver', 'Diver', '+3% move speed', [{ s: 'speed', inc: 0.03 }]);
lt(3, 'lastDance', 'Last Dance', '+3% attack speed', [{ s: 'atkSpeed', inc: 0.03 }]);
lt(4, 'weedkiller', 'Weedkiller', '+5% status strength', [{ s: 'status', inc: 0.05 }]);
lt(5, 'onTime', 'On Time', 'Skills recover 3% faster', [{ s: 'cdr', add: 0.03 }]);
lt(6, 'castIron', 'Cast Iron', '+5 armour', [{ s: 'armour', add: 5 }]);
lt(7, 'discharged', 'Discharged', '+5% life', [{ s: 'maxHp', inc: 0.05 }]);
lt(8, 'showstopper', 'Showstopper', '+3% critical chance', [{ s: 'crit', add: 0.03 }]);
lt(9, 'balanced', 'Balanced', '+8% coins, +2% luck', [{ s: 'coin', inc: 0.08 }, { s: 'luck', add: 0.02 }]);
T[FINAL.title.id] = { ...FINAL.title, why: 'Break the Mimic' };
// ---- achievements ----
t('ascendant', 'Ascendant', '+3% damage and life', [{ s: 'dmg', inc: 0.03 }, { s: 'maxHp', inc: 0.03 }], { how: (m) => m.asc.rank >= 1, why: 'Ascend once' });
t('purifier', 'Purifier', '+5% spirit from kills', [{ s: 'spirit', inc: 0.05 }], { how: (m) => m.stats.kills >= 5000, why: 'Purify 5,000 anomalies' });
t('keeper', 'Keeper of Secrets', '+3% luck', [{ s: 'luck', add: 0.03 }], { how: (m) => m.secrets.length >= 10, why: 'Find 10 secrets' });
t('hunter', 'Treasure Hunter', '+8% coins, +3% experience', [{ s: 'coin', inc: 0.08 }, { s: 'xp', inc: 0.03 }], { how: (m) => m.secrets.length >= 25, why: 'Find 25 secrets' });
t('foldFinder', 'Who Folded Whom', '+5% damage, +5% life, +5% speed', [{ s: 'dmg', inc: 0.05 }, { s: 'maxHp', inc: 0.05 }, { s: 'speed', inc: 0.05 }], { how: (m, n) => m.secrets.length >= n, why: 'Find every secret' });
t('deepWalker', 'Deep Walker', '+4% damage, +4% life', [{ s: 'dmg', inc: 0.04 }, { s: 'maxHp', inc: 0.04 }], { how: (m) => (m.endlessBest || 0) >= 25, why: 'Clear depth 25 in Endless' });
t('goodCompany', 'Good Company', '+3% experience, +3% coins', [{ s: 'xp', inc: 0.03 }, { s: 'coin', inc: 0.03 }], { how: (m) => (m.survivors || []).length >= 12, why: 'Bring every survivor home' });

export const TITLES = T;
export const TITLE_IDS = Object.keys(T);
