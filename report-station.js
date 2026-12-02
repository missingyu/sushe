document.addEventListener('DOMContentLoaded',()=>{
// Original teammate document remains byte-for-byte unchanged in its own style/JS realm.
const host=document.createElement('section');host.id='report-station-host';host.hidden=true;host.setAttribute('aria-label','第六点位 · 报告台');
const frame=document.createElement('iframe');frame.id='report-station-frame';frame.title='报告台 · 队友原始模块';frame.allow='fullscreen';frame.setAttribute('allowfullscreen','');
const back=document.createElement('button');back.id='report-station-back';back.textContent='返回室外场景';back.onclick=()=>{host.hidden=true;document.querySelector('#finish-experience')?.focus();window.dispatchEvent(new CustomEvent('actual-scene-change',{detail:{name:'室外安全开阔区域（集合位置待核实）',mapPoint:null}}));};host.append(frame,back);document.body.append(host);
window.addEventListener('report-station-open',()=>{host.hidden=false;if(!frame.getAttribute('src'))frame.src=SCENE.reportStation.entryNode;window.dispatchEvent(new CustomEvent('actual-scene-change',{detail:{name:'报告台',mapPoint:null}}));frame.focus();});
});