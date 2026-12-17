import test from 'node:test';
import assert from 'node:assert/strict';
import {installAppearance} from '../src/appearance.mjs';

function setup(host,initial,registry){
  const el=()=>({dataset:{},style:{setProperty(k,v){this[k]=v}},classList:{toggle(k,v){this[k]=v}},listeners:{},children:[],value:'',setAttribute(k,v){this[k]=v},addEventListener(k,v){this.listeners[k]=v},removeEventListener(k){delete this.listeners[k]},replaceChildren(){this.children=[]},append(v){this.children.push(v)},focus(){},remove(){},showModal(){this.open=true},close(){this.open=false}});
  const elements={};
  const dialog=el(); dialog.querySelector=k=>elements[k]??=el();
  const body=el(),root=el(),button=el();
  let saved=initial;
  globalThis.location={hostname:host};
  globalThis.document={body,documentElement:root,createElement:k=>k==='dialog'?dialog:el()};
  globalThis.localStorage={getItem:()=>saved?JSON.stringify(saved):null,setItem:(k,v)=>{saved=JSON.parse(v)}};
  globalThis.fetch=()=>registry?Promise.resolve({ok:true,json:async()=>registry}):Promise.reject(Error('offline'));
  const stop=installAppearance(button,()=>{});
  return {root,body,dialog,button,stop,elements,saved:()=>saved};
}
test('Space apex and Netlify previews use the Celestial Canyon default',()=>{
  for(const host of ['mergercast.space','mergercast-space.netlify.app','dark.mergercast.space']){
    const s=setup(host);assert.match(s.root.style['--central-background'],/celestial.webp/);assert.equal(s.root.dataset.theme,'space');assert.equal(s.root.dataset.accent,'gold');assert.equal(s.root.style['--foreground-opacity'],'0.5');s.stop();
  }
});
test('Domain types use shared registry defaults',()=>{
  for(const [host,id] of [['mergercast.com','emerald'],['x.mergercast.group','golden'],['mergercast.org','tree-of-life'],['mergercast.pro','alpine'],['frinstazone.com','dry-village']]){
    const s=setup(host);assert.match(s.root.style['--central-background'],new RegExp(id+'\\.webp'));s.stop();
  }
});
test('Explicit choices, opacity and reset',()=>{
  const s=setup('mergercast.space',{background:'none',foreground:'parchment',accent:'green',opacity:150});
  assert.equal(s.root.style['--central-background'],'none');assert.equal(s.body.classList['background-hidden'],true);assert.equal(s.root.dataset.theme,'parchment');assert.equal(s.body.dataset.theme,undefined);assert.equal(s.root.style['--foreground-opacity'],'1');
  const range=s.elements['#appearance-opacity'];range.value='0';range.listeners.input();assert.equal(s.root.style['--foreground-opacity'],'0');assert.equal(s.saved().opacity,0);
  const bg=s.elements['#appearance-background'];bg.value='golden';bg.listeners.change();assert.match(s.root.style['--central-background'],/golden.webp/);assert.equal(s.body.classList['background-hidden'],false);
  s.elements['[data-action="reset"]'].listeners.click();assert.deepEqual(s.saved(),{background:'auto',foreground:'space',accent:'gold',opacity:50});assert.match(s.root.style['--central-background'],/celestial.webp/);s.stop();
});
test('Updated registry provides new default and rejects unsafe paths',async()=>{
  const s=setup('mergercast.space',null,{assets:[{id:'new',name:'New Canyon',path:'/canyons/new.webp'},{id:'bad',name:'External',path:'//evil.test/image.webp'}],domainDefaults:{'.space':'new'}});
  await new Promise(r=>setImmediate(r));
  assert.match(s.root.style['--central-background'],/new.webp/);assert.equal(s.elements['#appearance-background'].children.some(o=>o.value==='bad'),false);s.stop();
});
