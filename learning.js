document.addEventListener('DOMContentLoaded',()=>{
const $=s=>document.querySelector(s),done=new Set(),progress=document.createElement('output');progress.id='learning-progress';document.body.append(progress);function complete(k){done.add(k);window.dispatchEvent(new CustomEvent("learning-complete",{detail:{id:k}}));progress.textContent=done.size===5?'安全知识学习完成':'安全学习 '+done.size+' / 5';}progress.textContent='安全学习 0 / 5';
const current=document.createElement('span');current.id='route-selection';current.textContent='请选择逃生路线';document.querySelector('nav').append(current);window.addEventListener('route-selected',e=>{current.textContent='当前选择：'+SCENE.routes.find(r=>r.id===e.detail.id).name;complete('route');});
let step=0;const steps=['观察当前通道方向','沿地面箭头辨认前进方向','确认通道状况，按现场指引继续'];const guide=document.createElement('div');guide.id='route-guide';guide.hidden=true;guide.innerHTML='<span id="step-message"></span><button id="step-prev">上一步</button><button id="step-next">下一步</button><button id="step-exit">退出体验</button>';document.body.append(guide);function showStep(){ $('#step-message').textContent=(step+1)+' / 3 · '+steps[step];$('#step-prev').disabled=step===0;$('#step-next').disabled=step===2;window.dispatchEvent(new CustomEvent('route-step',{detail:{step}}));}$('#step-prev').onclick=()=>{step=Math.max(0,step-1);showStep();};$('#step-next').onclick=()=>{step=Math.min(2,step+1);showStep();};$('#step-exit').onclick=()=>$('#follow').click();window.addEventListener('route-experience',e=>{guide.hidden=!e.detail.active;if(e.detail.active){step=0;showStep();}});
const maps = SCENE.maps;
const floorNavigation = SCENE.floorNavigation;
let actualScene = null, mapIndex = 0, scale = 1, mx = 0, my = 0;
let activeExit = null, backupNodes = [];
const sourceMap = m => '3F_evacuation_plan_assets/' + m.file;
const path = (m, route) => route.mapPoints[m.id];
function routeSvg(m, scope) {
  return SCENE.routes.map(route => {
    const color = '#' + route.color.toString(16).padStart(6, '0');
    const markerId = `map-arrow-${scope}-${m.id}-${route.id}`;
    return `<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${color}"/></marker></defs><polyline marker-end="url(#${markerId})" data-map-route="${route.id}" points="${path(m, route).map(p => p.join(',')).join(' ')}" stroke="${color}" ${route.id === 'backup' ? 'stroke-dasharray="12 8"' : ''}/>`;
  }).join('');
}
function markerSvg(m) {
  return `<rect class="dorm-start" x="${m.start[0]-20}" y="${m.start[1]-29}" width="40" height="58" rx="5" stroke="#00a66f"/><circle class="map-position" cx="${m.start[0]}" cy="${m.start[1]}" r="10" fill="#00ad78"/><text x="${m.start[0]+25}" y="${m.start[1]+62}">10347 · 起点</text>`;
}
function exitSvg(m, miniature = false) {
  return floorNavigation.exits.map(exit => {
    const [x, y] = exit.points[m.id];
    const [bx, by, bw, bh] = exit.bounds[m.id];
    const [lx, ly, anchor] = exit.labels[m.id];
    const number = exit.name.match(/\d+/)[0];
    const attributes = miniature ? '' : `data-floor-exit="${exit.id}" role="button" tabindex="0" aria-label="查看${exit.name}"`;
    return `<g class="floor-exit ${activeExit === exit.id ? 'is-selected' : ''}" data-exit-id="${exit.id}" ${attributes}><title>${exit.name}，${exit.location}</title><rect class="floor-exit-bound" x="${bx-3}" y="${by-3}" width="${bw+6}" height="${bh+6}" rx="4"/><circle class="floor-exit-dot" cx="${x}" cy="${y}" r="${miniature ? 14 : 11}"/>${miniature ? '' : `<text class="floor-exit-label" x="${lx}" y="${ly}" text-anchor="${anchor}">楼梯出口 · ${number}号旁</text>`}</g>`;
  }).join('');
}
function compassMarkup(className) {
  return `<div class="map-north ${className}" role="img" aria-label="指北针：原3F楼层图上方为北，不表示全景相机朝向"><svg viewBox="0 0 44 50" aria-hidden="true"><text x="22" y="12" text-anchor="middle">N</text><g transform="rotate(${floorNavigation.north.degrees} 22 29)"><path d="M22 17L12 42L22 35Z" fill="#c3f0d4"/><path d="M22 17L32 42L22 35Z" fill="#548b71"/></g></svg><span>北 · 楼层图</span></div>`;
}
const map = document.createElement('dialog');
map.id = 'floor-map';
map.setAttribute('aria-labelledby', 'floor-map-title');
map.innerHTML = `<button id="map-close">关闭</button><h2 id="floor-map-title">3F楼层疏散与出口总览</h2><p id="floor-reference-note">立体图与平面图对照；10347对应47号宿舍，图示3处楼梯间出口。</p><div class="map-tools"><button id="map-full">完整图</button><button id="map-detail">楼层放大图</button><button id="map-minus" aria-label="缩小地图">−</button><button id="map-plus" aria-label="放大地图">＋</button><button id="map-reset">查看全层</button></div><div id="map-viewport"><div id="map-world"><img id="map-image" alt="3F疏散图，显示13号、61号、40号房附近楼梯间出口" draggable="false"><svg id="map-overlay"></svg></div>${compassMarkup('map-north-full')}</div><section id="floor-exit-overview" aria-label="三楼图示的全部楼梯间出口"><div class="floor-exit-heading"><strong>3F楼梯间出口 · 3处</strong><span>点击定位，不改变主备路线</span></div><div id="floor-exit-buttons"></div><p id="floor-exit-feedback" role="status">已展示全层3处楼梯间出口，开放状态以现场为准。</p></section><details id="map-legend"><summary>图例、方位与安全提示</summary><p><span class="legend-main">━━</span> 绿色实线箭头：主路线候选；<span class="legend-backup">┄┄</span> 橙黄色虚线箭头：备用路线候选。浅绿色框与圆点：原图图示楼梯间出口；跳动圆点：当前有依据的位置。</p><p>指北针依据原3F疏散图的N标记，图上方为北。全景相机未作地理北向标定，指北针不会跟随镜头假转动。红色设施符号按原图图例解读。</p><p>紫色路线为最远备用方向，经上方电梯厅右转前往13号房附近楼梯。仅在主、备方向受阻且此方向安全时使用。</p><p>不乘普通电梯，不返回取物，不进入浓烟或受阻通道，遵从现场指挥。</p></details>`;
document.body.append(map);
const view = $('#map-viewport'), world = $('#map-world');
const exitButtons = $('#floor-exit-buttons');
for (const exit of floorNavigation.exits) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.exitFocus = exit.id;
  button.innerHTML = `<strong>${exit.name}</strong><span>${exit.location}</span>`;
  button.onclick = () => focusExit(exit.id);
  exitButtons.append(button);
}
function position(m) {
  const route = SCENE.routes.find(r => r.id === RouteState.selected);
  if (!route || RouteState.step < 0) return m.start;
  const points = path(m, route);
  return points[Math.min(points.length-1, Math.round((RouteState.step+1)/3*(points.length-1)))];
}
function transform() { world.style.transform = `translate(${mx}px,${my}px) scale(${scale})`; }
function fit() {
  const m = maps[mapIndex];
  scale = Math.min(view.clientWidth/m.w, view.clientHeight/m.h);
  mx = (view.clientWidth-m.w*scale)/2;
  my = (view.clientHeight-m.h*scale)/2;
  transform();
}
function syncExitSelection() {
  document.querySelectorAll('#map-overlay [data-exit-id],#mini-overlay [data-exit-id]').forEach(g => g.classList.toggle('is-selected', g.dataset.exitId === activeExit));
  exitButtons.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.exitFocus === activeExit)));
}
function focusExit(id) {
  const exit = floorNavigation.exits.find(e => e.id === id);
  if (!exit) return;
  activeExit = id;
  const [x, y] = exit.points[maps[mapIndex].id];
  scale = Math.max(scale, Math.min(1.6, view.clientWidth/300, view.clientHeight/180));
  mx = view.clientWidth/2-x*scale;
  my = view.clientHeight/2-y*scale;
  transform();
  syncExitSelection();
  $('#floor-exit-feedback').textContent = `${exit.name}：${exit.location}。已在原图中定位，通行及开放状态仍以现场为准。`;
}
function syncMap() {
  document.querySelectorAll('[data-map-route]').forEach(p => {
    p.style.opacity = !RouteState.selected || p.dataset.mapRoute === RouteState.selected ? '1' : '.2';
  });
  for (const [svg, m] of [[$('#map-overlay'), maps[mapIndex]], [$('#mini-overlay'), maps[0]]]) {
    const marker = svg?.querySelector('.map-position');
    if (!marker) continue;
    const pt = actualScene ? (actualScene.mapPoint ? (m.id === 'full' ? actualScene.mapPoint : (actualScene.backup ? null : m.start)) : null) : position(m);
    marker.style.display = pt ? '' : 'none';
    if (pt) { marker.setAttribute('cx', pt[0]); marker.setAttribute('cy', pt[1]); }
  }
  const otherFloor = actualScene?.backup && actualScene.floor < 3;
  if ($('#mini-note')) $('#mini-note').textContent = otherFloor
    ? `${actualScene.floor}F · ${actualScene.name} · 未提供本层平面图，所示3F图仅作参考`
    : actualScene ? '当前场景：'+actualScene.name+(actualScene.mapPoint ? '' : ' · 地图位置待核实')
    : '当前位置：10347 · 47号宿舍';
  $('#floor-reference-note').textContent = otherFloor
    ? `当前为${actualScene.floor}F，未提供本层平面图；以下为3F出口资料，不表示当前楼层出口位置。`
    : '10347对应47号宿舍，图示3处楼梯间出口。';
  syncExitSelection();
}
function loadMap(i) {
  mapIndex = i;
  const m = maps[i];
  $('#map-image').src = sourceMap(m);
  world.style.width = m.w+'px';
  world.style.height = m.h+'px';
  $('#map-overlay').setAttribute('viewBox', `0 0 ${m.w} ${m.h}`);
  $('#map-overlay').innerHTML = routeSvg(m, 'full-view')+markerSvg(m)+exitSvg(m);
  syncMap();
  fit();
  if (activeExit) focusExit(activeExit);
}
function openMap() { map.showModal(); loadMap(0); complete('map'); }
const entry = document.createElement('button'); entry.id = 'map-entry'; entry.onclick = openMap;
document.querySelector('nav').append(entry);
const mini = document.createElement('aside'); mini.id = 'mini-map';
mini.innerHTML = `<div class="mini-heading"><b>3F 楼层定位</b><button id="mini-toggle" aria-label="收起小地图">−</button></div><button id="mini-open" aria-label="查看3F全层出口与疏散地图"><img src="3F_evacuation_plan_assets/${maps[0].file}" alt="3F楼层定位"><svg id="mini-overlay" viewBox="0 0 ${maps[0].w} ${maps[0].h}">${routeSvg(maps[0], 'mini-view')+markerSvg(maps[0])+exitSvg(maps[0], true)}</svg>${compassMarkup('map-north-mini')}</button><button id="mini-exit-overview">3F出口总览 · 3处</button><p id="mini-note">当前位置：10347 · 47号宿舍</p>`;
document.body.append(mini);
$('#mini-open').onclick = openMap;
$('#mini-exit-overview').onclick = () => { activeExit = null; openMap(); };
$('#mini-toggle').onclick = () => {
  mini.classList.toggle('collapsed');
  const collapsed = mini.classList.contains('collapsed');
  $('#mini-toggle').textContent = collapsed ? '+' : '−';
  $('#mini-toggle').setAttribute('aria-label', collapsed ? '展开小地图' : '收起小地图');
};
$('#map-close').onclick = () => map.close();
$('#map-full').onclick = () => loadMap(0);
$('#map-detail').onclick = () => { loadMap(1); zoom(1.6); };
$('#map-reset').onclick = () => {
  activeExit = null; fit(); syncExitSelection();
  $('#floor-exit-feedback').textContent = '已展示全层3处楼梯间出口，开放状态以现场为准。';
};
function zoom(f, cx = view.clientWidth/2, cy = view.clientHeight/2) {
  const next = Math.max(.15, Math.min(4, scale*f));
  mx = cx-(cx-mx)*next/scale; my = cy-(cy-my)*next/scale;
  scale = next; transform();
}
$('#map-minus').onclick = () => zoom(.8); $('#map-plus').onclick = () => zoom(1.25);
view.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : .9); }, { passive: false });
const pointers = new Map(); let distance = 0, dragStart = null, mapDragged = false, suppressUntil = 0;
view.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 1) { dragStart = [e.clientX, e.clientY]; mapDragged = false; }
  distance = 0;
});
view.addEventListener('pointermove', e => {
  const old = pointers.get(e.pointerId); if (!old) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]);
    if (distance) zoom(d/distance);
    distance = d; mapDragged = true;
  } else if (dragStart && (mapDragged || Math.hypot(e.clientX-dragStart[0],e.clientY-dragStart[1])>5)) {
    mapDragged = true;
    mx += e.clientX-old[0]; my += e.clientY-old[1]; transform();
  }
  if (mapDragged && !view.hasPointerCapture(e.pointerId)) view.setPointerCapture(e.pointerId);
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(name, e => {
  pointers.delete(e.pointerId); distance = 0;
  if (mapDragged) suppressUntil = performance.now()+250;
  if (!pointers.size) dragStart = null;
});
view.addEventListener('click', e => {
  if (performance.now() < suppressUntil) return;
  const exit = e.target.closest('[data-floor-exit]');
  if (exit) focusExit(exit.dataset.floorExit);
});
$('#map-overlay').addEventListener('keydown', e => {
  if (!['Enter',' '].includes(e.key)) return;
  const exit = e.target.closest('[data-floor-exit]');
  if (exit) { e.preventDefault(); focusExit(exit.dataset.floorExit); }
});
new ResizeObserver(() => { if (map.open) { fit(); if (activeExit) focusExit(activeExit); } }).observe(view);
window.addEventListener('route-change', syncMap);
window.addEventListener('map-position-change', syncMap);
window.addEventListener('route-step', e => RouteState.setStep(e.detail.step));
window.addEventListener('route-experience', e => { if (!e.detail.active) RouteState.setStep(-1); });
const stops = document.createElement('div'); stops.id = 'backup-map-stops'; stops.hidden = true; map.append(stops);
window.addEventListener('backup-nodes', e => {
  backupNodes = e.detail.nodes; stops.hidden = false;
  stops.innerHTML = '<p>备用路线点位可自由跳转。二楼、一楼不显示精确定位。</p>';
  backupNodes.forEach((node, index) => {
    const b = document.createElement('button'); b.textContent = node.floor+'F · '+node.name;
    b.setAttribute('aria-current', index === e.detail.index ? 'step' : 'false');
    b.onclick = () => { map.close(); window.dispatchEvent(new CustomEvent('backup-jump', {detail:{index}})); };
    stops.append(b);
  });
});
window.addEventListener('actual-scene-change', e => {
  actualScene = e.detail.name==='10347' ? null : {...e.detail, mapPoint: null};
  $('#mini-map .mini-heading b').textContent = (actualScene?.floor || 3)+'F 楼层定位';
  $('#mini-open img').src = sourceMap(maps[0]);
  $('#map-detail').hidden = !!actualScene?.backup;
  if (!actualScene?.backup) stops.hidden = true;
  if (map.open) loadMap(0);
  syncMap();
});
syncMap();
const module=document.createElement('section');module.id='facility-learning';$('#photo-wrap').after(module);let active='',demo=0;
const demoText=['认识柜体及内部设备：现场柜门照片未展示内部，本图仅为原理示意。','水带与水枪通过接口连接；示意连接关系不替代实操培训。','了解水带展开、可靠连接与阀门控制水流的原理。','双人协同控制水带与水枪方向。仅受训人员在现场条件允许时按规定操作。'];
function diagram(){return '<svg class="hydrant-diagram" viewBox="0 0 600 145" aria-label="消火栓原理示意"><rect x="15" y="15" width="110" height="110" rx="8"/><text x="25" y="55">柜体／阀门</text><circle cx="70" cy="90" r="18"/><path class="water" d="M125 90 Q220 15 310 90 T480 90"/><path d="M480 90 L550 60"/><text x="240" y="130">消防水带</text><text x="470" y="35">水枪接口</text></svg>';}
function renderDemo(){module.innerHTML='<b>原理示意图 · 非现场内部实物</b>'+diagram()+'<p>'+demoText[demo]+'</p><button id="demo-prev">上一演示步骤</button> <button id="demo-next">下一演示步骤</button><p class="safety-note">优先报警和撤离，不为操作设备耽误逃生。未经训练的学生不应在真实火灾中自行操作消火栓。</p>';$('#demo-prev').disabled=demo===0;$('#demo-next').textContent=demo===3?'完成学习':'下一演示步骤';$('#demo-prev').onclick=()=>{demo--;renderDemo();};$('#demo-next').onclick=()=>{if(demo<3){demo++;renderDemo();}else{complete('hydrant');$('#demo-next').disabled=true;$('#demo-next').textContent='已完成';}};module.dataset.step=demo;module.querySelectorAll('.hydrant-diagram rect,.hydrant-diagram circle,.hydrant-diagram path').forEach((part,i)=>{part.style.cursor='pointer';part.setAttribute('tabindex','0');part.setAttribute('role','button');const explain=['柜体：保护和收纳消防设备。','阀门：由受训人员控制供水。','水带：输送消防用水。','水枪及接口：连接水带并控制出水方向。'][i];part.setAttribute('aria-label',explain);part.onclick=()=>{module.querySelector('p').textContent=explain;part.style.stroke='#ffce89';};part.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')part.click();};});}
function quiz(question,answers,correct,explanation,key){module.innerHTML='<p>'+question+'</p>'+answers.map((a,i)=>`<button data-answer="${i}">${a}</button>`).join(' ')+'<p id="answer-feedback" role="status"></p>';module.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.answer===correct;$('#answer-feedback').textContent=(ok?'正确。':'请重新判断。')+explanation;if(ok)complete(key);});}
function loadFacility(){const src=$('#photo').getAttribute('src')||'';if(document.querySelector('dialog').dataset.external==='true'){module.innerHTML=document.querySelector('dialog').dataset.descriptionHtml||('<p>'+ (document.querySelector('dialog').dataset.description||'现场图示，具体以现场标识为准。')+'</p>');return;}active=src.includes('alarm')?'alarm':src.includes('hydrant')?'hydrant':'exit';if(active==='alarm'){module.innerHTML='<p>报警器通过声与光提示危险。收到警报后应保持冷静，按安全疏散指示及时撤离。</p><button id="listen-alarm">听一听报警声</button> <button id="alarm-quiz">回答小问题</button>';$('#listen-alarm').onclick=()=>{window.dispatchEvent(new Event('learning-alarm'));module.classList.add('alarm-feedback');setTimeout(()=>module.classList.remove('alarm-feedback'),1800);};$('#alarm-quiz').onclick=()=>quiz('听到火灾警报后，首先应该做什么？',['保持冷静，按安全疏散指示撤离','回宿舍收拾财物'],0,'不要返回宿舍收拾财物。','alarm');}else if(active==='hydrant'){module.innerHTML='<button id="demo-start">认识消防栓 · 模拟操作演示</button><p class="safety-note">仅为知识教学。优先报警和撤离，真实操作须受过训练且现场条件允许。</p>';$('#demo-start').onclick=()=>{demo=0;renderDemo();};}else{module.innerHTML='<p>绿色标识帮助辨认疏散方向。低位标识便于在部分烟雾条件下观察，但不意味着浓烟通道可以安全通行。</p><button id="exit-zoom">放大观察箭头</button> <button id="exit-quiz">方向识别测试</button>';$('#exit-zoom').onclick=()=>$('#more').click();$('#exit-quiz').onclick=()=>quiz('假设前方出现烟雾，你应该如何判断撤离方向？',['只要有箭头就直接进入浓烟','结合现场指示、通道状况和救援指引选择安全方向'],1,'不能仅凭箭头进入浓烟或受阻通道，应遵从现场救援指引。','exit');}}
new MutationObserver(loadFacility).observe($('#photo'),{attributes:true,attributeFilter:['src']});
});
