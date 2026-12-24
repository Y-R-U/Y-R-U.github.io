// Volume sliders for the settings panel, next to whatever else is there.
export function addVolumes(audio) {
  const body = document.querySelector('#panelBody'); if (!body) return; const box = document.createElement('div'); box.id = 'volumes'; body.append(box); const rows = [];
  const row = (kind, label) => { const r = document.createElement('div'); r.className = 'row tall'; r.innerHTML = `<label class="lab" for="v_${kind}">${label}<output></output></label><input type="range" id="v_${kind}" min="0" max="100" step="5">`; box.append(r); const i = r.querySelector('input'), o = r.querySelector('output'), show = () => { i.value = Math.round(audio.volume[kind] * 100); o.textContent = i.value === '0' ? 'Off' : i.value + '%'; }; i.addEventListener('input', () => { audio.set(kind, i.value / 100); show(); }); i.addEventListener('change', () => { if (kind === 'fx') audio.play('tick', { gain: 1.5 }); }); rows.push(show); show(); };
  row('music', 'Music'); row('fx', 'Sounds'); const voices = () => { if (!document.querySelector('#r_voice, #v_voice')) row('voice', 'Voices'); rows.forEach(f => f()); };
  for (const t of ['pointerup', 'click']) document.querySelector('#bCog')?.addEventListener(t, voices); document.querySelector('#bReset')?.addEventListener('click', () => { audio.reset(); rows.forEach(f => f()); });
}
