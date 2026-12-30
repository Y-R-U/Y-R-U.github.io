// Only Ward's resumable world travels. Graphics preferences remain device-local.
import { heroLevel } from './game/level.js';
import { levelFor } from './game/skills.js';

const META = 'ward.sync', LAST = 'ward.sync.restored';
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const parse = value => { try { return JSON.parse(value); } catch { return null; } };
const revision = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join('-');
const played = d => !!(d?.version === 2 && d.place && d.places && d.story?.hero);
function describe(d) {
  const level = heroLevel(k => levelFor(d.skills?.[k] || 0));
  return 'Level ' + Math.floor(level + 1e-6) + ' · ' + (d.place || 'Ward') + ' · ' + Math.floor((d.clock || 0) / 60) + ' min';
}

// Use the strict slot API. A failed read is never permission to replace a save.
// A revision identifies a shared checkpoint, independent of either device's clock.
export function syncWard(save, auth, slot, status, choose, reload = () => location.reload()) {
  let meta = parse(read(META)) || {}, raw = read('ward.world');
  let user = null, generation = 0, timer, running = false, again = false, stopped = false;
  let paused = false, conflict = null, changed = !!meta.dirty;
  const remember = () => localStorage.setItem(META, JSON.stringify(meta));
  function schedule(ms) {
    if (!user || stopped || conflict || paused || timer) return;
    timer = setTimeout(() => { timer = null; sync(); }, ms);
  }
  function restore(remote, uid) {
    const key = uid + '/' + remote.revision;
    if (sessionStorage.getItem(LAST) === key) throw Error('Restore already attempted');
    sessionStorage.setItem(LAST, key);
    if (!save.replace(remote.world)) { sessionStorage.removeItem(LAST); throw Error('Storage full'); }
    stopped = true;
    meta = { uid, base: remote.revision, dirty: false };
    try { remember(); } finally { reload(); }
  }
  async function sync() {
    if (!user || stopped || conflict || paused) return;
    if (running) { again = true; return; }
    clearTimeout(timer); timer = null;
    const uid = user, epoch = generation;
    const active = () => !stopped && epoch === generation && auth.signedIn && auth.user.uid === uid;
    running = true;
    status('Checking save…');
    try {
      const remote = await slot.loadForUser(uid);
      if (!active()) return;
      const theirs = parse(remote?.world), ours = parse(raw);
      if (remote && (typeof remote.revision !== 'string' || !remote.revision || !played(theirs))) {
        status('Check cloud save before syncing'); return;
      }
      const same = !!remote && meta.uid === uid && meta.base === remote.revision;
      const other = meta.uid && meta.uid !== uid;
      if (remote && !same && !meta.reset && (!raw || (!other && meta.base && !changed && !meta.dirty))) {
        restore(remote, uid);
        return;
      }
      if (remote && raw && !played(ours)) { status('Finish local setup first'); return; }
      if ((remote && !same) || (other && played(ours))) {
        const pending = conflict = { uid, remote };
        status('Choose a save');
        choose(ours, theirs, which => {
          if (pending !== conflict || !active()) return;
          conflict = null;
          if (which === 'later') { paused = true; status('Sync paused · retry'); return; }
          if (which === 'cloud') {
            try { restore(remote, uid); } catch { status('Restore failed · retry'); }
          } else {
            meta = { uid, base: remote?.revision, dirty: true };
            changed = true; sync();
          }
        });
        return;
      }
      if (!played(ours)) { status('Waiting for first save'); return; }
      if (same && !changed && !meta.dirty) { status('Synced'); return; }
      const payload = { revision: revision(), savedAt: Date.now(), world: raw };
      status('Saving…');
      await slot.saveForUser(uid, payload, remote?.revision ?? null);
      if (!active()) return;
      changed = raw !== payload.world;
      meta = { uid, base: payload.revision, dirty: changed };
      remember();
      status(changed ? 'Save pending' : 'Synced');
      if (changed) schedule(8000);
    } catch {
      if (active()) { status('Sync paused · retry'); schedule(45000); }
    } finally {
      running = false;
      if (again) { again = false; schedule(0); }
    }
  }
  save.watch(value => {
    if (stopped) return;
    if (value == null) {
      stopped = true; clearTimeout(timer);
      localStorage.setItem(META, JSON.stringify({reset:true}));
      return;
    }
    if (value === raw) return;
    raw = value;
    // Ignore the initial local persist while loading an existing synced save.
    if (meta.base && !meta.dirty && !window.__seen) return;
    changed = true;
    if (!meta.dirty) { meta.dirty = true; remember(); }
    if (!conflict && !paused && user) status('Save pending');
    if (document.hidden) sync(); else schedule(8000);
  });
  function account(u) {
    const uid = u && !u.anon ? u.uid : null;
    if (user === uid) return;
    user = uid; generation++; paused = false; conflict = null;
    clearTimeout(timer); timer = null;
    if (uid) sync(); else status('Saved locally');
  }
  auth.onChange(account);
  account(auth.user);
  return { sync, retry() { paused = false; return sync(); }, flush() { if (changed) sync(); } };
}

const guest = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
function avatar(el, u) {
  el.classList.toggle('member', !!u);
  el.innerHTML = guest;
  if (!u) return;
  const initial = (u.name || u.email || '•').trim()[0]?.toUpperCase() || '•';
  el.textContent = initial;
  if (u.photo?.startsWith('https://')) {
    const img = new Image();
    img.alt = ''; img.referrerPolicy = 'no-referrer';
    img.onerror = () => { if (img.isConnected) el.textContent = initial; };
    img.src = u.photo; el.replaceChildren(img);
  }
}

function chooseSave(local, remote, select) {
  const dialog = document.createElement('dialog');
  dialog.id = 'wardChoice';
  dialog.innerHTML = '<h2>Choose your Ward save</h2><p></p>';
  dialog.querySelector('p').textContent = remote
    ? 'This device and your account have different progress. The save you choose replaces the other one.'
    : 'This device has progress from another account. Copy it to this account?';
  for (const [key,label,d] of [['cloud','Use account save',remote],['local','Use this device',local],['later','Decide later',null]]) {
    if (!d && key !== 'later') continue;
    const b = document.createElement('button');
    b.textContent = label;
    if (d) {
      const info = document.createElement('small');
      info.textContent = describe(d); b.append(info);
    }
    b.onclick = () => dialog.close(key);
    dialog.append(b);
  }
  dialog.onclose = () => { dialog.remove(); select(dialog.returnValue || 'later'); };
  document.body.append(dialog);
  dialog.showModal();
}

export async function connect(save, checkpoint) {
  const mini = document.createElement('span'), full = document.createElement('button');
  mini.id = 'wardMini'; mini.setAttribute('aria-hidden','true');
  full.id = 'wardAccount'; full.type = 'button'; full.setAttribute('aria-label','Player account');
  avatar(mini); avatar(full);
  document.querySelector('#bCog').append(mini);
  const close = document.querySelector('#bClose');
  const state = document.createElement('button');
  state.id = 'wardSync'; state.type = 'button'; state.hidden = true;
  close.before(state, full);
  // Keep track of local edits even if the shared modules cannot be fetched.
  save.watch(value => {
    if (value == null) localStorage.setItem(META, JSON.stringify({reset:true}));
    else if (window.__seen) {
      const m = parse(read(META));
      if (m?.base && !m.dirty) localStorage.setItem(META, JSON.stringify({...m,dirty:true}));
    }
  });
  let open, sync, authReady = false, member, message = 'Saved locally';
  const unavailable = () => { state.hidden = false; state.textContent = 'Offline · retry'; };
  full.onclick = () => open ? open() : unavailable();
  state.onclick = () => {
    if (!sync || !authReady) { location.reload(); return; }
    checkpoint();
    sync.retry();
  };
  try {
    const { mountAccount, auth, cloud } = await import('/lib/auth/ui.js');
    // Sign-in is shared. Ward owns all save decisions, including account switches.
    open = mountAccount({accent:'#56c5b7'}).open;
    const host = document.querySelector('#br8t-account'), root = host.shadowRoot;
    root.querySelector('.fab').hidden = true;
    root.querySelector('.fab').style.display = 'none';
    document.documentElement.style.setProperty('--br8t-account-space','0px');
    host.addEventListener('keydown', e => e.stopPropagation());
    const panelStatus = () => {
      const line = root.querySelector('.sync');
      if (line && line.textContent !== message) line.textContent = message;
    };
    new MutationObserver(panelStatus).observe(root,{childList:true,subtree:true});
    const status = text => {
      message = text; state.textContent = text;
      state.title = 'Sync Ward now';
      state.setAttribute('aria-label', text + '. Sync Ward now');
      panelStatus();
    };
    auth.onChange(u => {
      const signed = u && !u.anon ? u : null;
      if (member !== signed?.uid) document.querySelector('#wardChoice')?.remove();
      member = signed?.uid;
      authReady = !!u;
      avatar(mini,signed); avatar(full,signed);
      full.title = signed ? signed.name || signed.email || 'Player account' : 'Sign in';
      state.hidden = !signed;
    });
    sync = syncWard(save, auth, cloud.game('ward'), status, chooseSave);
    // A new device can sign in before committing to a new character.
    if (save.isNew) {
      const start = document.createElement('button');
      start.id = 'wardResume'; start.textContent = 'Sign in to resume';
      start.onclick = () => open(); document.body.append(start);
      auth.onChange(u => { start.hidden = !!u && !u.anon; });
    }
    addEventListener('online', sync.sync);
    document.addEventListener('visibilitychange', () => document.hidden ? sync.flush() : sync.sync());
    addEventListener('pagehide', sync.flush);
    await auth.ready();
    if (!auth.user) unavailable();
  } catch { unavailable(); }
}
