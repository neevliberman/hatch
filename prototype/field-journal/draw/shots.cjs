// The 3D animals as flat drawings: Exo's own picture at rest, body and wings apart, in ink and in pencil. node shots.cjs out [folder...]
const {chromium}=require('playwright'),fs=require('fs');(async()=>{
const [out,...only]=process.argv.slice(2),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1000,height:1000},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:8123/STYLE.md');
await p.setContent('<base href="http://localhost:8123/"><style>body{margin:0;background:none}</style><div id=h></div>');
await p.evaluate(async()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){const c=g.call(this,t,{...o,preserveDrawingBuffer:true});if(/webgl/.test(t)&&!c.hid){c.hid=new Set;let v=null;const B=c.bindVertexArray.bind(c);c.bindVertexArray=a=>{v=a;B(a)};for(const n of['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){const f=c[n].bind(c);c[n]=(...a)=>{if(!c.hid.has(v))f(...a)}}window.GL=c}return c};
 const r=document.getElementById('h').attachShadow({mode:'open'});r.innerHTML='<style>:host{--paper:#f6f1e4;--ink:#2a2622}#c{width:1000px;height:1000px;display:block}</style><canvas id=c></canvas><div id=hint></div><div id=bar><span id=len></span><i id=rule></i><small id=credit></small></div>';
 const {mount}=await import('http://localhost:8123/exo/exo.js');window.exo=mount({canvas:r.getElementById('c'),root:r,embedded:true,over:true,manual:true});window.cv=r.getElementById('c')});
const T=fs.readFileSync('/home/user/hatch/prototype/field-journal/join.js','utf8'),tab=n=>eval('('+T.match(new RegExp('const '+n+' = (\\{[^}]*\\})'))[1]+')'),SIZE=tab('SIZE'),LOW=tab('LOW');
const L=JSON.parse(fs.readFileSync('/home/user/hatch/prototype/field-journal/exo/species/index.json')).filter(k=>k.pass&&(!only.length||only.some(o=>k.folder.includes(o))));
for(const k of L){const t=Date.now(),z=SIZE[k.atlas]||2.1;const r=await p.evaluate(async([k,z])=>{
  const o={};for(const seen of[true,false]){await exo.enter({species:k.folder,seen,screen:{x:500,y:500,length:400*z}});const a=exo.art,ex=a.extra||[],W=(a.paint?ex.slice(2).filter(m=>!m.b||m.e!==null):[...a.wings,a.lines,a.fringe,a.margin]).filter(Boolean).map(m=>m.a),B=(a.paint?[...ex.slice(0,2),...ex.slice(2).filter(m=>m.b&&m.e===null)]:[a.body,a.hair,a.crown,a.limb]).filter(Boolean).map(m=>m.a);
   for(const[n,h]of[['body',W],['wing',B],['all',[]]]){if(n==='all'&&!seen)continue;GL.hid=new Set(h);exo.S.t+=1e-3;exo.resize();exo.draw();o[(seen?'ink':'pen')+'-'+n]=cv.toDataURL('image/png')}GL.hid=new Set}return o},[k,z]);
 for(const n in r)fs.writeFileSync(`${out}/${k.atlas}-${n}.png`,Buffer.from(r[n].split(',')[1],'base64'));fs.writeFileSync(`${out}/${k.atlas}.json`,JSON.stringify({...k,low:LOW[k.atlas]||0}));console.log(k.atlas,k.name,Date.now()-t)}
await b.close()})()
