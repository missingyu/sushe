import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const tab=await (await fetch('http://127.0.0.1:9233/json/new?about:blank',{method:'PUT'})).json();
assert.ok(tab, 'Could not create a fresh test Chrome tab');
const ws=new WebSocket(tab.webSocketDebuggerUrl),pending=new Map(),errors=[];let id=0;
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown'||m.method==='Network.responseReceived'&&m.params.response.status>=400)errors.push(m.params)};
await new Promise(r=>ws.onopen=r);
const call=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});
const wait=t=>new Promise(r=>setTimeout(r,t));const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value};
const click=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
const size=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
const shot=async n=>fs.writeFile(new URL(n+'.jpg',import.meta.url),Buffer.from((await call('Page.captureScreenshot',{format:'jpeg',quality:85})).data,'base64'));
await call('Network.enable');await call('Runtime.enable');await size(1440,900);await call('Page.navigate',{url:process.env.SCENE03_TEST_URL || 'http://127.0.0.1:8033'});await wait(1200);
await ev("localStorage.removeItem('scene03Visited')");await call('Page.reload');await wait(1400);await shot('desktop');
const camera=()=>ev("({...document.querySelector('.panorama').dataset})");
const key=key=>call('Input.dispatchKeyEvent',{type:'keyDown',key});
async function look(k,count=1){for(let i=0;i<count;i++)await key(k);await wait(850)}
const reload=async()=>{await call('Page.reload');await wait(1100)};
assert.ok(await ev("document.querySelectorAll('.panorama').length===1&&!document.querySelector('.views,[data-view]')"));
const baseline=await camera();
for(const [type,x,y] of [['mousePressed',720,490],['mouseMoved',790,440],['mouseReleased',790,440]])await call('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
await wait(700);const dragged=await camera();assert.ok(Math.abs(dragged.yaw-baseline.yaw)>2&&Math.abs(dragged.pitch-baseline.pitch)>1);
await reload();
async function point(id){return ev(`(()=>{const b=document.querySelector('[data-id="${id}"]'),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:!b.hidden&&document.elementFromPoint(x,y)?.closest('button')===b}})()`)}
async function tap(id){const q=await point(id);assert.ok(q.hit,id+' visible and reachable '+JSON.stringify(q));for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:q.x,y:q.y,button:'left',clickCount:1})}
async function detail(id){
 const before=await camera();await tap(id);await wait(900);
 assert.ok(await ev("!document.querySelector('.dialog').hidden&&document.querySelector('.detailArt img').naturalWidth>0"));
 if(id==='ext')await shot('facility');if(id==='alarm'||id==='exit')await shot(id+'-hd');
 if(id==='map'){await ev("document.querySelector('.detailArt').dispatchEvent(new WheelEvent('wheel',{deltaY:-420}))");assert.ok(await ev("!document.querySelector('.detailArt img').style.transform.endsWith('scale(1)')"));await click('.reset')}
 await key('Escape');await wait(950);const after=await camera();for(const field of ['yaw','pitch','zoom'])assert.ok(Math.abs(before[field]-after[field])<.07,id+' '+field)
}
async function dragYaw(degrees){
 const fov=+(await camera()).fov*Math.PI/180;
 const width=await ev('innerWidth'),f=width/(4*Math.tan(fov/4));
 let pixels=degrees*Math.PI/180*f;
 while(Math.abs(pixels)>.2){
  const dx=Math.sign(pixels)*Math.min(Math.abs(pixels),width*.38);
  const x=width/2+dx/2,y=await ev('innerHeight*.5');
  await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:x-dx,y,buttons:1});
  await wait(115);await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:x-dx,y,button:'left',clickCount:1});pixels-=dx;
 }
 await wait(750)
}
async function turnTo(u){const a=+(await camera()).yaw;await dragYaw(((u*360-a+540)%360+360)%360-180)}
for(const [width,height] of [[1920,1080],[2560,1440]]){
 await size(width,height);await reload();await wait(500);
 const a=await camera();await shot('after-'+width);
 assert.equal(a.texture,'8192x1669');
 assert.ok(+a.fov>=75&&+a.fov<=90);
 assert.deepEqual(await ev("(()=>{const c=document.querySelector('canvas');return [c.width,c.height]})()"),[width,height]);
 await ev("window.frameAudit=[];window.measuring=true;requestAnimationFrame(function sample(t){if(window.measuring){frameAudit.push(t);requestAnimationFrame(sample)}})");
 await dragYaw(360);const timing=await ev("(()=>{window.measuring=false;const d=frameAudit.slice(1).map((v,i)=>v-frameAudit[i]).sort((a,b)=>a-b);return {samples:d.length,medianMs:d[Math.floor(d.length/2)],p95Ms:d[Math.floor(d.length*.95)]}})()");
 console.log('headless rAF',width,timing);const b=await camera();assert.ok(Math.abs(b.yaw-a.yaw-360)<1,JSON.stringify([a,b]));
 console.log('full turn',width,height,a.backend,a.texture,'fov',a.fov,'turn',b.yaw-a.yaw);
 await shot('loop-'+width);
}
await size(1440,900);await reload();const level=await camera();await look('ArrowUp',3);assert.ok(+(await camera()).pitch>+level.pitch+.35);await shot('look-up');
await look('ArrowDown',6);assert.ok(+(await camera()).pitch< -1.4);await shot('look-down');await reload();
await turnTo(0);await shot('seam-pillar');await turnTo(3423/8192);await shot('seam-corridor');await turnTo(.690);await shot('rear');await turnTo(6710/8192);await shot('left');await detail('hydrant');await detail('smoke');await detail('quiet');
await turnTo(1950/8192);await detail('map');await detail('elevator');await turnTo(3500/8192);await shot('right');await detail('alarm');await detail('ext');
await turnTo(4647/8192);await detail('exit');assert.equal(await ev("JSON.parse(localStorage.scene03Visited).length"),8);
await turnTo(3054/8192);await shot('corridor-to-hall');await tap('p2');await wait(1500);await shot('pillar-passage');await tap('p1');await wait(900);assert.ok(await ev("document.querySelector('.tip').textContent.includes('04')"));
for(const [w,h] of [[1920,1080],[375,667],[390,844]]){await size(w,h);await wait(400);assert.ok(await ev("document.documentElement.scrollWidth===innerWidth&&document.querySelector('.panorama').clientHeight===innerHeight"))}
await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await reload();
const touch=(type,points)=>call('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
const initial=await camera();await touch('touchStart',[[250,400]]);await wait(60);await touch('touchMove',[[200,365]]);await wait(60);await touch('touchMove',[[145,300]]);await wait(110);await touch('touchEnd',[]);await wait(900);const moved=await camera();assert.ok(Math.abs(moved.yaw-initial.yaw)>3&&Math.abs(moved.pitch-initial.pitch)>1,JSON.stringify({initial,moved}));await shot('mobile');
await turnTo(2377/8192);await click('[data-id=map]');await wait(800);
const center=await ev("(()=>{let r=document.querySelector('.detailArt').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");
const [mx,my]=center;
await touch('touchStart',[[mx-25,my],[mx+25,my]]);await touch('touchMove',[[mx-66,my],[mx+66,my]]);await touch('touchEnd',[]);
assert.ok(await ev("parseFloat(document.querySelector('.detailArt img').style.transform.split('scale(')[1])>1.5"));
await touch('touchStart',[[mx,my]]);await touch('touchMove',[[mx+40,my+15]]);await touch('touchEnd',[]);
assert.ok(await ev("!document.querySelector('.detailArt img').style.transform.startsWith('translate(0px, 0px)')"));await click('.reset');await click('.close');
await ev(`(async()=>{const {initScene}=await import('./scene.js');let host=document.createElement('div');document.body.prepend(host);window.cb=[];let tour=initScene(host,{routes:{p1:'test'},onPrevious:()=>cb.push('prev'),onNavigate:id=>cb.push(id)});await new Promise(r=>setTimeout(r,500));host.querySelector('[data-id=p1]').click();await new Promise(r=>setTimeout(r,900));host.querySelector('.back').click();tour.destroy();host.remove()})()`);
assert.deepEqual(await ev('cb'),['scene04','prev']);assert.deepEqual(errors,[]);console.log('PASS single panorama, eight facilities, route, camera restoration, touch, map, integration and network');ws.close();await fetch('http://127.0.0.1:9233/json/close/'+tab.id);
