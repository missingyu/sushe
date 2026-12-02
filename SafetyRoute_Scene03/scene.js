import {cylindricalView} from './panorama.js';
import {facilities,panorama,config} from './config.js';
const asset=file=>new URL('./assets/'+file,import.meta.url).href;
const paths={elevator:'M6 5h12v15H6z M12 5v15 M8 3l2-2 2 2 M14 1l2 2 2-2',map:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2z M9 3v16 M15 5v16',ext:'M8 11q0-3 4-3t4 3v10H8z M12 8V4h5 M9 2h5v2H9z M9 5Q4 5 4 12',hydrant:'M4 2h16v20H4z M15 12h2 M7 6h6 M7 16h5',p1:'M3 16l9-8 9 8 M6 20l6-5 6 5',p2:'M3 16l9-8 9 8 M6 20l6-5 6 5'};
function icon(id){return paths[id]?'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>':symbols[id]}
const symbols={elevator:'↕',map:'▤',ext:'♨',exit:'➜',hydrant:'▣',smoke:'⊘',quiet:'♩',alarm:'!',p1:'❯',p2:'❯'};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const photoCache=new Map();
function photo(file){
 if(!photoCache.has(file)){const img=new Image();img.src=asset(file);photoCache.set(file,img)}
 return photoCache.get(file);
}
export function initScene(root,options={}){
 const cfg={...config,...options},ac=new AbortController(),on=(el,n,fn,opt={})=>el.addEventListener(n,fn,{...opt,signal:ac.signal});
 root.classList.add('tour');
 root.innerHTML=`<div class="stage"><canvas class="panorama" aria-label="电梯厅中心环视"></canvas><div class="markers"></div></div><div class="shade"></div><div class="hud"><header><div class="brand"><b class="logo" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor"><circle cx="18" cy="18" r="15"/><path d="m25 9-4 13-11 5 5-14z"/><path d="m15 13 6 9"/></svg></b><div>安全路线<small>SAFETY ROUTE</small></div></div><div class="sceneInfo">03 / 电梯与消防设施</div><div class="actions"><button class="glass identifyBtn">◎ 安全识别</button><button class="icon help" aria-label="操作帮助">?</button><button class="icon full" aria-label="切换全屏">⛶</button></div></header><div><div class="row caption"><div><span class="tag">三楼　/　备用疏散区域</span><h1 class="viewTitle">电梯厅</h1></div><div class="routeActions"></div></div><div class="foot"><div class="navigator"><small class="count"></small><button class="navbtn back" aria-label="返回">↶</button></div></div></div></div><span class="glass tip">拖动环视 · 点击设施探索</span><div class="dialog" role="dialog" aria-modal="true" hidden><section class="panel"></section></div>`;
 const $=s=>root.querySelector(s),stage=$('.stage'),canvas=$('.panorama'),dialog=$('.dialog'),panel=$('.panel'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let visited=new Set();try{visited=new Set(JSON.parse(localStorage.scene03Visited||'[]'))}catch{}
 const start=({1:.86,2:.05,3:.47,4:.05,5:.42})[cfg.initialView]??(stage.clientWidth<600 ? .19 : .249);
 let renderer,cx=start,target=start,cy=.515,ty=.515,zoom=1,tz=1,w=1,h=1,frame,drag,velocity=0,velocityY=0,blockUntil=0,saved,focusTimer,idTimer,focusEl;
 function count(){ $('.count').textContent='已探索 '+visited.size+' / 8';$('.identifyBtn').title='已探索 '+visited.size+' / 8'}
 function hint(t){$('.tip').hidden=false;$('.tip').textContent=t}
 let lastFrame=performance.now();function step(now=performance.now()){const frames=clamp((now-lastFrame)/16.67,.2,10);lastFrame=now;
  if(renderer){
   const a=reduce?1:1-.8**frames;
   zoom+=(tz-zoom)*a;
   [target,ty]=renderer.constrain(target+velocity*frames,ty+velocityY*frames,tz);
   velocity*=.8**frames;velocityY*=.8**frames;
   [cx,cy]=renderer.constrain(cx+(target-cx)*a,cy+(ty-cy)*a,zoom);
   renderer.draw(cx,cy,zoom);
   [w,h]=renderer.dragScale(zoom);
  }frame=requestAnimationFrame(step)
 }
 async function loadPanorama(){
  const texture=photo(panorama.image);await texture.decode();if(ac.signal.aborted)return;
  const anchors=panorama.points.map(([id,x,y])=>{
   const button=document.createElement('button'),u=x/panorama.referenceWidth,v=y/panorama.referenceHeight;
   const name=facilities[id]?.[0]||(id==='p1'?'前往立柱后方备用通道':'回到电梯厅');
   button.className='pin '+(id.startsWith('p')?'route':'');button.dataset.id=id;
   button.dataset.u=u;button.dataset.v=v;button.setAttribute('aria-label',name);
   button.innerHTML=icon(id)+'<em>'+name+'</em>';$('.markers').append(button);
   return {button,u,v};
  });
  renderer=cylindricalView(canvas,texture,anchors);
 }
 let closingTimer;function open(content){clearTimeout(closingTimer);dialog.classList.remove("leaving");panel.innerHTML='<button class="icon close" aria-label="关闭">×</button>'+content;dialog.hidden=false;root.classList.add("focused");$('.close').focus()}
 function close(){clearTimeout(focusTimer);root.classList.remove("focused");if(!dialog.hidden){dialog.classList.add("leaving");clearTimeout(closingTimer);closingTimer=setTimeout(()=>{dialog.hidden=true;dialog.classList.remove("leaving")},reduce?0:230)}if(saved){if(cfg.id===saved.view){target=saved.x;ty=saved.y;tz=saved.zoom;}saved=null}focusEl?.focus({preventScroll:true})}
 function inspect(id,pin){
  if(saved)return;
  focusEl=pin;saved={view:cfg.id,x:cx,y:cy,zoom};velocity=velocityY=0;
  const u=Number(pin.dataset.u),x=u+Math.round(cx-u),y=Number(pin.dataset.v);
  if(id==='p2'){
   target=Math.min(cx-.08,x-.18);ty=.53;tz=.98;
   focusTimer=setTimeout(()=>{target=.044+Math.round(cx-.044);ty=.54;tz=1;saved=null;hint('已回到电梯厅 · 从白色立柱右后方继续')},reduce?0:500);
   return;
  }
  target=x;ty=y;
  if(id==='p1'){
   focusTimer=setTimeout(()=>{
    target=x+.009;ty=y-.032;tz=1.13;
    focusTimer=setTimeout(()=>{
     saved=null;const route=cfg.routes?.p1;
     if(!route){hint('已到立柱后方备用通道入口 · 点位 04 待接入');return}
     if(cfg.onNavigate)cfg.onNavigate('scene04',route);else location.assign(route);
    },reduce?0:360);
   },reduce?0:320);
   return;
  }
  tz=1.18;
  focusTimer=setTimeout(()=>{
 const [name,file,type,title,body]=facilities[id];visited.add(id);try{localStorage.scene03Visited=JSON.stringify([...visited])}catch{}count();
 open(`<div class="detailArt" data-object="${id}"><img draggable="false" alt="${name}" src="${asset(file)}"></div><div class="copy"><div class="micro">设施档案　/　${type}</div><h2>${name}</h2><h3 class="${id==='elevator'?'warning':''}">${title}</h3><p>${body}</p>${id==='map'?'<p>滚轮或双指缩放 · 拖动查看</p><button class="glass reset">恢复原始大小</button>':''}</div>`);if(id==='map')mapControls($('.detailArt'),$('.reset'))
 },reduce?0:330)}
 function turn(dx,dy=0){if(!dialog.hidden||saved)return;target+=dx*stage.clientWidth/w*.24;ty+=dy*stage.clientHeight/h*.16;$('.tip').hidden=true}
 on(root,'click',e=>{const b=e.target.closest('button');if(!b||performance.now()<blockUntil)return;
 if(b.matches('.close'))return close();if(!dialog.hidden)return;
 $('.tip').hidden=true;if(saved)return;
 if(b.dataset.id)return inspect(b.dataset.id,b);
 if(b.matches('.left,.right'))turn(b.matches('.left')?-1:1);
 if(b.matches('.identifyBtn')){root.classList.add('identify');clearTimeout(idTimer);idTimer=setTimeout(()=>root.classList.remove('identify'),4000);hint('安全识别 · 已探索 '+visited.size+' / 8')}
 if(b.matches('.help')){focusEl=b;open('<div class="copy"><div class="micro">FIELD GUIDE　/　操作帮助</div><h2>探索电梯厅</h2><p>拖动或使用方向键环视，点击圆形标记查看设施。可连续转动一周，查看电梯厅正面、宿舍门与背面设施。金色箭头指引你从右侧走廊返回电梯厅，再前往立柱后方的备用通道。</p><p>按 Esc 返回当前视角。</p></div>')}
 if(b.matches('.full')){(document.fullscreenElement?document.exitFullscreen():root.requestFullscreen()).catch(()=>hint('当前浏览器未开放全屏'))}
 if(b.matches('.back')){if(cfg.onPrevious)cfg.onPrevious();else if(cfg.previousUrl)location.assign(cfg.previousUrl);else hint('上一场景待小组接入')}

 });
 on(stage,'pointerdown',e=>{
  if(saved||!dialog.hidden||drag||!e.isPrimary||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,vx:0,vy:0,moved:false};
  velocity=velocityY=0;$('.tip').hidden=true;
 });
 on(window,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  if(!drag.moved)stage.setPointerCapture(e.pointerId);
  drag.moved=true;target-=dx/w;ty-=dy/h;
  const dt=Math.max(8,e.timeStamp-drag.time);
  drag.vx=clamp(-dx/dt,-1.4,1.4)*10/w;drag.vy=clamp(-dy/dt,-1.4,1.4)*10/h;
  drag.x=e.clientX;drag.y=e.clientY;drag.time=e.timeStamp;
 });
 function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.moved){if(!reduce&&e.type==='pointerup'&&e.timeStamp-drag.time<90){velocity=drag.vx;velocityY=drag.vy}blockUntil=performance.now()+140}
  drag=null;
 }
 on(window,'pointerup',release);on(window,'pointercancel',release);
 const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 on(window,'keydown',e=>{if(e.key==='Escape')close();if(dialog.hidden&&arrows[e.key]){e.preventDefault();turn(...arrows[e.key])}
if(!dialog.hidden&&e.key==='Tab'){const buttons=[...panel.querySelectorAll('button')];e.preventDefault();buttons[(buttons.indexOf(document.activeElement)+1)%buttons.length].focus()}});
 count();loadPanorama().catch(()=>hint('场景图片加载失败，请刷新重试'));Object.values(facilities).forEach(item=>photo(item[1]));step();
 return {id:cfg.id,destroy(){ac.abort();renderer?.destroy();clearTimeout(closingTimer);cancelAnimationFrame(frame);clearTimeout(focusTimer);clearTimeout(idTimer);root.replaceChildren();root.classList.remove('tour','identify','focused')}}
}
function mapControls(box,reset){let z=1,x=0,y=0,pts=new Map();const img=box.firstChild;
 function draw(){let mx=Math.max(0,(img.clientWidth*z-box.clientWidth)/2),my=Math.max(0,(img.clientHeight*z-box.clientHeight)/2);x=clamp(x,-mx,mx);y=clamp(y,-my,my);img.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'}
 box.onwheel=e=>{e.preventDefault();z=clamp(z*Math.exp(-e.deltaY*.002),1,6);draw()};reset.onclick=()=>{z=1;x=y=0;draw()};
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY])};
 box.onpointermove=e=>{const old=pts.get(e.pointerId);if(!old)return;const other=[...pts].find(([id])=>id!==e.pointerId)?.[1];if(other){const dist=(a,b)=>Math.hypot(a-other[0],b-other[1]);z=clamp(z*dist(e.clientX,e.clientY)/Math.max(1,dist(...old)),1,6)}else{x+=e.clientX-old[0];y+=e.clientY-old[1]}pts.set(e.pointerId,[e.clientX,e.clientY]);draw()};
 box.onpointerup=box.onpointercancel=e=>pts.delete(e.pointerId)
}
