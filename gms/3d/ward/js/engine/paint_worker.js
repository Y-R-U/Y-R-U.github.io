// See paint.js.
onmessage = async ({ data: { id, file, name, args } }) => {
  try { const out = await (await import(file))[name](...args), move = new Set(); for (const v of ArrayBuffer.isView(out) ? [out] : Object.values(out)) if (v?.buffer instanceof ArrayBuffer) move.add(v.buffer); postMessage({ id, out }, [...move]); }
  catch (e) { postMessage({ id, error: String(e) }); }
};
