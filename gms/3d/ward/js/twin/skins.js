// kind -> how it looks. Both looks answer to the same calls: build(entity) -> { object, setStep(step, info), update(dt) }.
import { buildReal } from './real.js';

const magic = new Map(); let build = null, loading = null;
// The magical forms are not fetched before somebody asks for them: they are no part of what a place opens with.
export const loadForms = () => loading ||= Promise.all([import('../skins/magic/index.js'), import('../skins/magic/form.js')]).then(([i, f]) => { build = f.buildForm; for (const k in i.FORMS) if (!magic.has(k)) magic.set(k, i.FORMS[k]); });
// after loadForms, before the things get their other look; gives back the way to undo it
export const register = (kind, form) => { const was = magic.get(kind); magic.set(kind, form); return () => { was ? magic.set(kind, was) : magic.delete(kind); }; };
export const hasMagic = kind => magic.has(kind);
export const formOf = kind => magic.get(kind);
export const skin = {
  real: (entity, ctx) => buildReal(entity, ctx.object, ctx),           // ctx.object: the prop from js/props
  magic: (entity, ctx) => build(magic.get(entity.kind), entity, ctx),
};
