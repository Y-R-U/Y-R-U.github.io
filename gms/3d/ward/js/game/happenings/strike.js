// When the next lantern goes out: js/game/happenings/complaint.js
import { TUNE } from '../tuning.js';
import { LANTERNS } from '../../places/park/tonight.js';
const T = TUNE.complaint;
// plain rules; Node can test them. looks: the hero has the lanterns before him. last: may the last one go now.   -> 'out' in front of him, 'missed' while he was elsewhere, or ''
export function strike(s, clock, looks, last = true) {
  if (s.at === undefined || (s.dark || 0) >= LANTERNS || clock < s.at || !last && s.dark === LANTERNS - 1) return '';
  if (looks) { s.dark = (s.dark || 0) + 1; s.at = clock + T.every; return 'out'; }
  if (!(s.dark > 0) || clock < s.at + T.grace) return '';
  s.dark++; s.at = clock + T.every * 0.7; return 'missed';
}
