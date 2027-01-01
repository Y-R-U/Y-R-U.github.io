// node tools/game/test_tune.mjs [port]: the hero's remark about the tune is heard, in the right voice; a remark without a recording stays a subtitle
import { player, sleep } from './lib.mjs';
const [port = '9244'] = process.argv.slice(2), S = '__ward.story', T = "I've got a tune in my head. It goes wrong near the end. I like that bit."; let bad = 0;
for (const me of ['man', 'woman']) {
  const g = await player({ port, out: '.', size: [390, 844], query: `fresh=1&scene=air&me=${me}&quality=low` }), { ev, until } = g, ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', `${me}: ${n}`, x); };
  await until(`window.__ready===true&&!!${S}?.walks`, 60000); await g.press('canvas'); await until(`${S}.running`, 15000);
  for (let i = 0; i < 200 && await ev(`${S}.running`); i++) { await ev(`(document.querySelector('#answers button')||document.querySelector('canvas')).dispatchEvent(new MouseEvent('click',{bubbles:true}));${S}.skip?.();1`); await ev("dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'}))||1"); await sleep(250); }
  ok('nobody else is talking', await until(`!${S}.running&&!__ward.game.talking()`, 20000)); ok('there is sound', await until(`${S}.voice.running`, 5000));
  // Mum and Dad chat now and then; the game keeps its remarks until they are done
  const quiet = () => until(`!${S}.running&&!__ward.game.talking()&&!__ward.game.ui.speaking`, 20000), count = () => ev(`${S}.voice.played.filter(id=>id.startsWith('happen_')).length`);
  await quiet(); const n = await count(); await ev(`__ward.game.remark('One. It just needed asking.','happen','one');1`); await sleep(1500); ok('no recording: a subtitle only', await count() === n && await ev('!!__ward.game.ui.speaking'));
  await quiet(); await ev(`__ward.game.remark(${JSON.stringify(T)},'happen','tune');1`); ok('the tune is heard', await until(`${S}.voice.played.includes('happen_tune_${me}')`, 6000), await ev(`${S}.voice.played.slice(-2).join()`)); ok('and can be read', await ev(`document.body.innerText.includes('a tune in my head')`));
}
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
