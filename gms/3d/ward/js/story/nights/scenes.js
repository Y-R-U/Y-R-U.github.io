// The fourth chapter, as data: clothes, being fetched from the station, the way home, the morning after, back on the ward. Steps as in ../opening.js, ../home/scenes.js and ../walks/scenes.js
import { CAR } from '../home/scenes.js';
const say = (...l) => l.map(id => ({ say: id })), START = [{ mark: 'start' }, { scene: true }, { hold: true }], END = [{ view: null }, { wait: 0.3 }], quietly = (...l) => l.map(id => ({ say: id, view: false }));
const ask = (p, tones = ['honest', 'joke', 'scared', 'silent']) => ({ ask: tones.map(t => ({ tone: t, ...(t === 'silent' ? {} : { say: `${p}_h_${t}` }), reply: [`${p}_r_${t}`] })) });
// the door opens, the hero walks out by himself; `waiting` stands or comes in the lobby
const out = [{ do: 'door' }, { wait: 1.4 }], way = [{ view: null }, { scene: false }, { hold: false }, { until: 'inLobby', nag: ['fa_nag'], every: 13, help: 7, stop: true }, { mark: 'lobby' }, { scene: true }, { hold: true }];
const drive = (...steps) => CAR ? [{ view: null }, { do: 'driveOn' }, { wait: 2.6 }, ...steps, { wait: 2 }, { do: 'driveOff' }, { wait: 1.8 }] : [{ view: null }, { lids: [0, 0.9] }, { wait: 0.6 }];
const night = (waiting, before, after, home) => ({ at: 'station', waiting, enter: ['real', 'night'], steps: [...START, { do: 'keyCome' }, { view: 'sergeant' }, { arrive: 'sergeant' }, ...before, ...out, ...way, { do: 'meet' }, { view: waiting[0] }, { arrive: waiting[0] }, ...after, { do: 'leave' }, ...drive(...home)] });
const morning = (...steps) => ({ at: 'home', wakes: true, enter: ['real', 'inBed'], steps: [{ mark: 'start' }, { scene: true }, { hold: true }, { lids: [0, 0] }, { wait: 1.2 }, ...steps, ...END] });
const ward = steps => ({ at: 'ward', wakes: true, enter: ['real', 'bed', 'byBed'], steps });
const wake = [{ mark: 'start' }, { lids: [0, 0] }, { wait: 1 }, { lids: [0.4, 1.3] }, { lids: [0.08, 0.35] }, { wait: 0.3 }, { lids: [1, 1.3] }, { view: 'nurse' }, { wait: 0.8 }], comes = [{ mark: 'after' }, { do: 'atBedside' }, { place: ['doctor', -0.7, 2.5, 'hero'] }, { do: 'steps' }, { walk: ['doctor', [[-2.3, 1.98]], 'hero', 0.95] }, { view: 'doctor' }, { arrive: 'doctor' }, { wait: 0.3 }], up = [{ do: 'staffGo2' }, { wait: 1.6 }, { do: 'getUp' }, { do: 'staffBack' }, ...END];

export const SCENES = {
  clothes: { at: 'home', enter: ['real', 'awake'], steps: [...START, { do: 'pile' }, { do: 'mumBrings' }, { view: 'mum' }, { do: 'near' }, { say: 'cl_stop' }, { arrive: 'mum' }, ...say('cl_bag', 'cl_iron'), ask('cl'), { do: 'pileGone' }, { say: 'cl_turn' }, { do: 'mumTurns' }, { view: null }, { wait: 0.9 }, { lids: [0, 0.8] }, { do: 'dress' }, { wait: 1.3 }, { do: 'sleeve' }, { lids: [1, 1.3] }, { wait: 4.4 }, { do: 'sleeveDone' }, { wait: 0.6 }, { do: 'mumLooks' }, { view: 'mum' }, { wait: 0.9 }, ...say('cl_there', 'cl_pocket'), { do: 'dadPeeks' }, { view: 'dad' }, { wait: 0.5 }, { say: 'cl_dad' }, { do: 'done' }, ...END] },

  // the first time: before Dad has come
  first: { at: 'station', waiting: ['dad'], hidden: true, enter: ['real', 'night'], steps: [...START, { do: 'boxCome' }, { view: 'constable' }, { arrive: 'constable' }, { wait: 0.5 }, ...say('fa_rang', 'fa_thanks', 'fa_clue', 'fa_doctor', 'fa_p'), ask('fa'), { do: 'keyCome' }, { view: 'sergeant' }, { arrive: 'sergeant' }, { say: 'fa_out' }, ...out, { say: 'fa_step' }, ...way,
    { do: 'aside' }, { do: 'enters' }, { view: 'dad' }, { arrive: 'dad' }, { wait: 0.5 }, { say: 'fa_hello' }, { wait: 0.6 }, { view: 'slippers' }, { wait: 1.9 }, { say: 'fa_shoes' }, ask('fa2'), { mark: 'after' }, { do: 'here' }, { do: 'tape' }, { view: 'tape' }, { wait: 0.9 }, { say: 'fa_tape' }, { do: 'tapeDone' }, { say: 'fa_sign' }, { do: 'toCounter' }, { say: 'fa_sign2' }, { wait: 0.4 }, { view: 'slippers' }, { wait: 1.3 }, ...say('fa_six', 'fa_get', 'fa_got'), { do: 'box' }, { view: 'constable' }, { arrive: 'constable' }, { wait: 0.3 }, ...say('fa_rolls', 'fa_ty', 'fa_14', 'fa_bye'), { do: 'leave' },
    ...drive(...quietly('da_belt'), { wait: 0.4 }, ...quietly('da_on'), { wait: 2 }, ...quietly('da_rolls'), { wait: 2.4 }, ...quietly('da_little'), { wait: 0.5 }, ...quietly('da_where'), { wait: 0.5 }, ...quietly('da_lights'), { wait: 2.2 }, { do: 'redLight' }, { wait: 3 }, { do: 'mist' }, { wait: 8.5 }, ...quietly('da_red'), { do: 'greenLight' }, { wait: 3.4 }, ...quietly('da_thanks'), { wait: 0.9 }, ...quietly('da_up'), { wait: 2 }, ...quietly('da_stairs'))] },

  // and the other times, by what was broken, how often, what was put right and what was said: choose() in index.js
  telly: night(['dad'], say('te_open'), [{ say: 'te_dad' }, ask('te')], [...quietly('te_d1'), { wait: 1.6 }, ...quietly('te_d2')]),
  tidy: night(['mum'], [{ view: 'blanket' }, { wait: 0.8 }, { say: 'ti_open' }], [{ say: 'ti_mum' }, { do: 'aside' }, ...say('ti_teach', 'ti_years'), ask('ti')], [...quietly('ti_d1'), { wait: 2 }, ...quietly('ti_d2')]),
  again: night(['dad'], [{ say: 'ag_open' }, { do: 'tea' }, { say: 'ag_tea' }], [{ say: 'ag_dad' }, { wait: 1.6 }, { say: 'ag_coat' }, ask('ag')], [{ wait: 1.5 }, ...quietly('ag_d1'), { wait: 3.5 }, ...quietly('ag_d2'), { wait: 0.8 }, ...quietly('ag_d3'), { wait: 2 }]),
  fridge: night(['mum'], say('ki_open', 'ki_best'), [{ say: 'ki_mum' }, ask('ki')], [...quietly('ki_d1'), { wait: 1.8 }, ...quietly('ki_d2'), { wait: 0.6 }, ...quietly('ki_d3')]),
  ward: night(['mum'], say('wa_open'), [{ say: 'wa_mum' }, ask('wa')], [...quietly('wa_d1'), { wait: 1.2 }, ...quietly('wa_d2')]),
  both: night(['mum', 'dad'], say('bo_open'), [...say('bo_mum', 'bo_dad'), ask('bo')], [...quietly('bo_d1', 'bo_d2'), { wait: 1.1 }, ...quietly('bo_d3')]),
  quiet: night(['dad'], say('qu_open'), [{ say: 'qu_dad' }, { wait: 0.6 }, ask('qu')], [{ wait: 3.5 }, ...quietly('qu_d1'), { wait: 0.7 }, ...quietly('qu_d2'), { wait: 2.5 }]),

  up_first: morning(...quietly('ma_curtain'), { lids: [0.5, 1] }, { lids: [0.15, 0.3] }, { lids: [1, 1.2] }, { do: 'sitUp' }, { view: 'mum' }, { wait: 0.6 }, { say: 'ma_tea' }, { do: 'dadDoor' }, { view: 'dad' }, { arrive: 'dad' }, { say: 'ma_slipper' }),
  up_jeans: morning({ lids: [1, 1.6] }, { do: 'sitUp' }, { view: 'mum' }, { wait: 0.6 }, { say: 'mn_jeans' }),
  up_porridge: morning({ lids: [1, 1.6] }, { do: 'sitUp' }, { view: 'dad' }, { wait: 0.6 }, { say: 'mn_porridge' }),
  up_down: morning(...quietly('mn_down'), { wait: 0.6 }, { lids: [1, 2] }, { do: 'sitUp' }, { wait: 1.2 }),

  // the unit: somebody comes by, and then the way home
  visit_mum: { at: 'unit', waiting: ['mum'], enter: ['real', 'visit'], steps: [...START, { do: 'comes' }, { view: 'mum' }, { arrive: 'mum' }, ...say('vm_hello', 'vm_grapes'), ask('vm'), { when: 'painted', yes: [{ say: 'vm_paint' }] }, { say: 'vm_bye' }, { do: 'goes' }, ...END] },
  visit_dad: { at: 'unit', waiting: ['dad'], enter: ['real', 'visit'], steps: [...START, { do: 'comes' }, { view: 'dad' }, { arrive: 'dad' }, ...say('vd_hello', 'vd_tap'), ask('vd'), { say: 'vd_bye' }, { do: 'goes' }, ...END] },
  collect: { at: 'unit', waiting: ['dad'], enter: ['real', 'visit'], steps: [...START, { do: 'desmond' }, { view: 'desmond' }, { arrive: 'desmond' }, { say: 'co_des' }, { do: 'comes' }, { view: 'dad' }, { arrive: 'dad' }, { say: 'co_dad' }, ask('co'), { say: 'co_tape' }, { do: 'tapeBack' }, { view: 'dad' }, { wait: 0.6 }, { say: 'co_ty' }, { view: null }, { lids: [0, 1.1] }, { do: 'carOn' }, { wait: 2.6 }, ...quietly('cd_1'), { wait: 1.6 }, ...quietly('cd_2'), { wait: 0.5 }, ...quietly('cd_3'), { wait: 2.6 }, { do: 'carOff' }, { wait: 1.6 }] },
  up_home: morning({ wait: 0.6 }, ...quietly('uh_mum'), { lids: [1, 1.6] }, { do: 'sitUp' }, { view: 'mum' }, { wait: 1.2 }, { do: 'dadDoor' }, { view: 'dad' }, { arrive: 'dad' }, { say: 'uh_dad' }),

  back1: ward([...wake, ...say('b1_hello', 'b1_bed', 'b1_all'), ask('b1'), { say: 'b1_late' }, ...comes, ...say('b1_doc', 'b1_day', 'b1_clothes'), ...up]),
  back2: ward([...wake, { say: 'b2_hello' }, { wait: 1.3 }, ...say('b2_ran', 'b2_cup'), ...comes, { say: 'b2_doc' }, ask('b2'), ...say('b2_carry', 'b2_swap'), ...up]),
  back3: ward([...wake, { say: 'b3_mug' }, ...comes, { say: 'b3_four' }, { wait: 0.5 }, ...say('b3_unit', 'b3_no'), ask('b3'), { say: 'b3_tea' }, ...up]),
  back4: ward([...wake, { say: 'b4_hello' }, ...comes, { say: 'b4_doc' }, ...up]),
};
export const FETCHED = ['ward', 'again', 'telly', 'fridge', 'tidy', 'both', 'quiet'], MORNINGS = ['up_jeans', 'up_porridge', 'up_down'];
