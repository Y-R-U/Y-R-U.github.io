// The opening as data. Words live in lines.json; what a step can do is in index.js (`ops`).
//   say id   lids [k, seconds]   hear [hertz, seconds]   view who|what|null   walk [who, points, yaw, pace]   place [who, x, z, yaw]   away who   pose [who, name]
//   until 'opened': the eyes stay shut while the other world is still being made; on a device that has never played, that would cost whole frames
//   ask [{ tone, say, reply }]   wait s   arrive who   until name + nag, every, help, stop   switch world + warn   do name   together [steps]   mark name   hold, scene true|false
// `stop` marks the points where Skip gives the game back to the player. A scene can be picked up at any mark; `enter` puts everybody in place first.
const BED = [-3.23, 1.15], SIDE_N = [-2.62, 0.16], SIDE_S = [-2.3, 1.98];
export const OPENING = [
  { id: 'wake', enter: ['real', 'bed', 'asleep'], steps: [
    { mark: 'start' }, { do: 'nurseAtWindow' }, { lids: [0, 0] }, { hear: [300, 0] }, { view: 'ceiling' }, { wait: 1.4 },
    { say: 'w_light', as: 'A voice', view: false }, { until: 'opened', giveUp: 9 }, { lids: [0.3, 1.5] }, { wait: 0.3 }, { lids: [0.04, 0.5] }, { wait: 0.5 },
    { walk: ['nurse', [[-1.3, -0.7], SIDE_N], 'hero'] }, { hear: [900, 2] }, { lids: [0.5, 1.4] }, { wait: 0.4 }, { lids: [0.12, 0.25] }, { lids: [0.6, 0.6] },
    { say: 'w_hello', as: 'A voice', view: false }, { hear: [20000, 3.5] }, { lids: [1, 1.2] }, { arrive: 'nurse' }, { view: 'nurse' }, { wait: 0.7 },
    { say: 'w_there' }, { say: 'w_name' },
    { ask: [{ tone: 'honest', say: 'w_h_honest', reply: ['w_r_honest'] }, { tone: 'joke', say: 'w_h_joke', reply: ['w_r_joke'] }, { tone: 'scared', say: 'w_h_scared', reply: ['w_r_scared'] }, { tone: 'silent', reply: ['w_r_silent'] }] },
    { say: 'w_fetch' }, { walk: ['nurse', [[-1.3, 0.3], [0.5, 2.6]]] }, { wait: 1.1 }, { lids: [0, 0.9] }, { wait: 0.5 },
  ] },
  { id: 'doctor', enter: ['real', 'bed'], steps: [
    { mark: 'start' }, { lids: [0, 0] }, { place: ['nurse', -2.5, 0.12, 'hero'] }, { place: ['doctor', -0.7, 2.5, 'hero'] }, { do: 'steps' }, { wait: 0.7 },
    { walk: ['doctor', [SIDE_S], 'hero', 0.95] }, { view: 'doctor' }, { lids: [1, 1.1] }, { arrive: 'doctor' },
    { say: 'd_hello' }, { say: 'd_tell' }, { say: 'd_mice' }, { say: 'd_house' }, { say: 'd_rats' }, { say: 'd_found' }, { say: 'd_remember' },
    { ask: [{ tone: 'honest', say: 'd_h_honest', reply: ['d_r_honest'] }, { tone: 'joke', say: 'd_h_joke', reply: ['d_r_joke'] }, { tone: 'scared', say: 'd_h_scared', reply: ['d_r_scared'] }, { tone: 'silent', reply: ['d_r_silent'] }] },
    { mark: 'after' }, { do: 'bothAtBed' }, { lids: [1, 0.6] },
    { say: 'd_break' }, { say: 'd_better' }, { say: 'd_today' },
    { ask: [{ tone: 'up', say: 'd_h_up', reply: ['d_r_up'] }, { tone: 'again', say: 'd_h_again', reply: ['d_r_again'] }, { tone: 'silent', reply: ['d_r_quiet'] }] },
    { say: 'd_nurse' }, { walk: ['doctor', [[-0.7, 2.6], [0.6, 3.5]]] }, { walk: ['nurse', [[-1.2, 0.5], [0.4, 2.9]]] }, { wait: 1.2 }, { lids: [0, 1.1] }, { do: 'steps' }, { wait: 0.8 },
  ] },
  { id: 'about', enter: ['real', 'alone'], steps: [
    { mark: 'start' }, { do: 'getUp' }, { scene: false }, { hold: false }, { free: true }, { wait: 5 },
    { do: 'tvOn' }, { until: 'seesTv', help: 5, giveUp: 22 }, { wait: 0.9 }, { say: 'a_tv', view: false }, { do: 'tvOff' }, { say: 'a_tv_v', view: false },
    { mark: 'eyes' }, { free: true }, { wait: 5 }, { do: 'eyesOn' }, { until: 'seesEyes', help: 5, giveUp: 22 }, { wait: 0.8 }, { say: 'a_eyes', view: false }, { say: 'a_eyes_v', view: false }, { do: 'eyesOff' },
    { mark: 'quiet' }, { free: true }, { wait: 4 }, { do: 'closeAsk' }, { together: [{ switch: 'magic', warn: 8 }, { wait: 4.5, then: { say: 'a_quiet', view: false } }], stop: true },
  ] },
  { id: 'guide', enter: ['magic', 'alone', 'lesson'], steps: [
    { mark: 'start' }, { scene: false }, { hold: true }, { teach: ['', 'look'] }, { wait: 0.9 }, { do: 'toadWakes' }, { wait: 0.7 }, { say: 'g_late', view: false }, { teach: ['look', 'look'] }, { say: 'g_over', view: false },
    { until: 'seesToad', nag: ['g_nag_look'], every: 8, help: 14, stop: true }, { teach: ['', 'look'] }, { say: 'g_look' }, { say: 'g_name' },
    { ask: [{ tone: 'honest', say: 'g_h_honest', reply: ['g_r_honest'] }, { tone: 'joke', say: 'g_h_joke', reply: ['g_r_joke'] }, { tone: 'scared', say: 'g_h_scared', reply: ['g_r_scared'] }, { tone: 'silent', reply: ['g_r_silent'] }] },
    { mark: 'come' }, { do: 'toadAwake' }, { hold: false }, { teach: ['stick', 'walk'] }, { say: 'g_come', view: 'guide' }, { until: 'nearToad', nag: ['g_nag_walk'], every: 14, stop: true }, { teach: ['', 'walk'] }, { do: 'swordForms' }, { say: 'g_near' },
    { mark: 'mouse' }, { do: 'toadAwake' }, { hold: false }, { teach: ['', 'walk'] }, { do: 'mouse' }, { do: 'point' }, { say: 'g_mouse', view: 'mouse' }, { do: 'unpoint' }, { do: 'mouseWakes' }, { teach: ['hit', 'hit'] }, { say: 'g_hit', view: false },
    { until: 'hits', nag: ['g_nag_hit'], every: 14, stop: true }, { teach: ['', 'hit'] }, { say: 'g_finish', view: false },
    { until: 'beaten', every: 99, stop: true }, { wait: 1.3 }, { do: 'overturn' }, { hold: true }, { view: 'guide' }, { say: 'g_won' }, { say: 'g_bye' }, { view: null }, { switch: 'real', warn: 1.6, stop: true },
  ] },
  { id: 'back', enter: ['real', 'alone'], steps: [
    { mark: 'start' }, { hold: true }, { scene: true }, { do: 'witness' }, { view: 'mess' }, { wait: 2.4 }, { do: 'nurseFinds' }, { wait: 0.9 }, { view: 'nurse' }, { say: 'b_hey' }, { arrive: 'nurse' }, { say: 'b_hands' },
    { ask: [{ tone: 'honest', say: 'b_h_honest', reply: ['b_r_honest'] }, { tone: 'joke', say: 'b_h_joke', reply: ['b_r_joke'] }, { tone: 'scared', say: 'b_h_scared', reply: ['b_r_scared'] }, { tone: 'silent', reply: ['b_r_silent'] }] },
    { say: 'b_chair' }, { say: 'b_toast' }, { do: 'title' },
  ] },
];
export { BED };
