import { SPEAKERS, TALK, CHOICES, AFTER, rueOpenAt, FIRM } from '../data/chip.js';
import { HUMAN_PLACES } from './humanside.js';

// S11 telemetry chip (sandbox only): the offer message, the Quietlight booth, the thread's talks, Rue's night meeting,
// the journal panel and the tracked lead. All of it is optional; ignoring it costs nothing.
export function createChip(G, { world, ui, audio, player, overlay }) {
  const sim = G.sim;
  const subs = [];
  const here = () => world.district?.id;
  let t = 0, rueHere = false;

  const free = () => G.state === 'free' && !G.runner.active && !G.fighting && !G.districts.busy && !ui.dialogue.open && !ui.panel.current && !overlay.cardOpen;
  function offer() {
    if (here() === 'home' || HUMAN_PLACES.has(here()) || !free()) return;
    const r = sim.chipOffer();
    if (!r.ok) return;
    sim.save();
    ui.hud.message({
      title: FIRM, text: `A message: "Paid research, no effort. Wear our telemetry chip and earn up to ${r.perWeek} cr a week for the hours you spend linked. Visit our booth on Brightline."`,
      buttons: [['Show me the booth', 'gold', () => { sim.chipTrack(true); ui.toast('Quietlight booth · Brightline', 'info', { sub: 'Pin Q on the minimap', ms: 2600 }); }], ['Not now', '', () => {}]], ms: 16000,
    });
  }

  const journal = () => ui.panel.open('chip', { ...sim.chipState(), booth: here() === 'brightline' && G.near?.id === 'quietlight' });
  const refresh = () => { if (ui.panel.current === 'chip') ui.panel.update({ ...sim.chipState(), booth: here() === 'brightline' && G.near?.id === 'quietlight' }); };
  async function say(who, lines) { for (const text of lines) await ui.dialogue.show({ ...SPEAKERS[who], text }); }

  async function booth() {
    const st = sim.chipState(), who = SPEAKERS.quietlight;
    if (st.ending?.id === 'remove' && !st.on) { await ui.dialogue.show({ ...who, text: 'Our records say you left the panel. We don\'t re-panel riders, sorry. Have a lovely evening!' }); return; }
    if (st.on) { journal(); return; }
    const i = await ui.dialogue.show({ ...who, text: `Hi! ${FIRM}. The chip sits behind your ear at home, your frame never notices. It logs how long you stay linked and we pay for it every week: about ${st.perWeek} cr if you play most days.`, choices: ['Fit the chip', 'What do you do with the data?', 'Not today'] });
    if (i === 1) { await ui.dialogue.show({ ...who, text: 'Human factors research! How people live through their frames. It\'s all very boring, honestly.' }); return booth(); }
    if (i !== 0) { sim.chipDecline(); ui.toast('No chip', 'info', { sub: 'The booth is here if you change your mind', ms: 2200 }); sim.save(); return; }
    const r = sim.chipFit();
    if (!r.ok) return;
    audio.sfx('contract_accept', { vol: 0.5 });
    await overlay.card(['TELEMETRY CHIP', 'Fitted at home, over the Link', 'Stipend every 7 days'], 1800);
    ui.toast('Quietlight panel · welcome', 'gold', { sub: 'Paid every 7th morning for the hours you spend linked', ms: 3400 });
    sim.save();
  }

  // returns true when the thread took over this interaction
  function interact(n) {
    if (n.id === 'quietlight') { booth(); return true; }
    if (n.id === 'rue') { rue(); return true; }
    const L = sim.chipLead();
    if (!L || L.npc !== n.id) return false;
    talk(n.id);
    return true;
  }
  async function talk(id) {
    const r = sim.chipTalk(id);
    if (!r.ok) return;
    await say(id, TALK[r.beat]);
    lead(r.beat);
    sim.save();
  }
  function lead(beat) {
    const L = sim.chipLead();
    audio.sfx('pickup', { vol: 0.5 });
    if (L) ui.toast(`Lead · ${L.who}`, 'story', { sub: `${L.at} · ${L.hours}`, ms: 4200 });
    else if (beat === 6) ui.toast('Thread closed', 'story', { sub: sim.chipState().ending?.desc || '', ms: 5200 });
  }
  async function rue() {
    const L = sim.chipLead();
    if (!L || L.npc !== 'rue') return;
    await say('rue', TALK[6].slice(0, -1));
    const i = await ui.dialogue.show({ ...SPEAKERS.rue, text: TALK[6].at(-1), choices: CHOICES.map((c) => ({ text: c.text, tag: c.tag })) });
    if (i < 0) { ui.toast('Rue waits by the boulevard', 'info', { sub: 'Until 04:00', ms: 2400 }); return; }
    const r = sim.chipChoose(CHOICES[i].id);
    if (!r.ok) return;
    await ui.dialogue.show({ ...SPEAKERS.rue, text: AFTER[r.ending.id] });
    ui.sting?.(r.ending.name, r.ending.desc, 'story', 4200);
    sim.save();
    setTimeout(() => G.districts.respawnResidents?.(), 1500);
  }

  sim.on('chip', (p) => {
    if (p.report) setTimeout(() => ui.toast('Quietlight · morning report', 'story', { sub: '"Linger score 94! You stayed linked longer than most riders your age. Thank you for staying!"', ms: 6000 }), 4800);
    if (p.pay || p.week) setTimeout(() => ui.toast(`Quietlight stipend · +${p.pay} cr`, 'gold', { sub: `${Math.round((p.logged || 0) / 60)} h linked this week · ${p.note}`, ms: 5200 }), 6000);
    if (p.report) setTimeout(() => { const L = sim.chipLead(); if (L) ui.toast(`Lead · ${L.who}`, 'info', { sub: `${L.at} · or let it go, it's only money`, ms: 4200 }); }, 11000);
  });
  sim.on('chip:beat', refresh);
  async function afterContract(out) {
    if (out?.chip === 'label') { await overlay.card(['THE LABEL', 'QUIETLIGHT → THE LINGER INDEX · 212 subscribers', '"Riders who stay linked, and what keeps them there."'], 3800); lead(5); }
    if (out?.chip === 'rue') ui.toast('Rue\'s drop delivered', 'gold', { sub: 'Another noticeboard knows what riders are worth', ms: 3000 });
  }
  const off = world.onDistrict?.((w, id) => { rueHere = id === 'aurum_plaza' && shouldRue(); });
  subs.push(ui.on('chip:open', journal));
  subs.push(ui.on('chip:track', () => { sim.chipTrack(); sim.save(); refresh(); }));
  subs.push(ui.on('chip:fit', () => { ui.panel.close(); booth(); }));
  subs.push(ui.on('chip:remove', () => { if (sim.chipRemove().ok) { ui.toast('Chip removed', 'info', { sub: 'No more stipend. The booth can fit it again any time', ms: 2600 }); sim.save(); } refresh(); }));
  subs.push(ui.on('panel:close', (name) => { if (name === 'chip') sim.chipSeen(); }));

  // the tracked lead: a marker only while a beat is active and the player asked for it
  function objective() {
    const st = sim.state.sandbox.chip;
    if (!st.track) return null;
    const id = here();
    if (!st.on && !st.ending && !st.fitDay) {
      if (st.offered == null || id !== 'brightline') return null;
      const b = world.interactables.find((i) => i.id === 'quietlight');
      return b ? { x: b.x, z: b.z, label: 'Quietlight booth' } : null;
    }
    const L = sim.chipLead();
    if (!L) return null;
    if (L.board || L.npc === 'rue' && id === L.district) {
      const r = L.npc === 'rue' && G.districts.residents.find((x) => x.id === 'rue');
      if (r) return { x: r.x, z: r.z, label: 'Rue' };
      if (L.npc === 'rue') { const s = world.sites.find((x) => x.id === 'npc_boulevard'); return s ? { x: s.x, z: s.z, label: 'By the boulevard · after 22:00' } : null; }
      const k = world.interactables.find((i) => i.id === 'contracts');
      return k ? { x: k.x, z: k.z, label: 'Contract board · data drop' } : null;
    }
    if (id === L.target) {
      const r = G.districts.residents.find((x) => x.id === L.npc) || world.interactables.find((i) => i.id === L.npc);
      return r ? { x: r.x, z: r.z, label: L.who } : null;
    }
    if (id === L.district) {
      const d = world.interactables.find((i) => i.id === L.target);
      return d ? { x: d.x, z: d.z, label: `${L.who} · ${L.at.split(' · ')[0]}` } : null;
    }
    return null;
  }
  const pinOn = (id) => {
    const C = sim.state.sandbox.chip;
    if (id === 'quietlight') return C.offered != null;
    const L = sim.chipLead();
    return !!L && L.target === id && here() === L.district;
  };

  function shouldRue() { const L = sim.chipLead(); return L?.npc === 'rue' && rueOpenAt(sim.sandboxClock().minute); }
  function update(dt) {
    if ((t -= dt) > 0) return;
    t = 2;
    offer();
    if (here() === 'aurum_plaza') { const want = shouldRue(); if (want !== rueHere) { rueHere = want; G.districts.respawnResidents?.(); } }
    else rueHere = false;
  }

  return {
    interact, objective, pinOn, update, journal, shouldRue, afterContract,
    dispose: () => { off?.(); for (const u of subs) u?.(); },
  };
}
