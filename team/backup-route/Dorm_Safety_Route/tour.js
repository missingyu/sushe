const $ = id => document.getElementById(id);
const rad = degrees => degrees * Math.PI / 180;
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stations = [
  { name: '宿舍走廊起点', floor: 3, hint: '沿走廊直走，前往茶水间交汇处。', action: '沿走廊直走', arrow: '↑', points: [[.53,.51],[.53,.555],[.53,.60],[.53,.65]], center: [.52,.51], gain: 1.31 },
  { name: '茶水间前的过道', floor: 3, hint: '经过交汇处时，先转向右侧的茶水间。', action: '看向右侧茶水间', arrow: '→', points: [[.50,.65],[.57,.66],[.64,.665],[.71,.665]], center: [.55,.55], gain: 1.14 },
  { name: '茶水间 · 右转处', floor: 3, hint: '面向饮水机，向右转入旁边的长走廊。', action: '向右转入长走廊', arrow: '→', points: [[.73,.66],[.79,.678],[.85,.68],[.90,.68]], center: [.74,.58], zoom: 1.24, file: '02', gain: 1.14 },
  { name: '右转后长走廊', floor: 3, hint: '茶水间在左侧，沿正前方的长走廊继续。', action: '沿长走廊直走', arrow: '↑', points: [[.56,.55],[.56,.59],[.56,.63],[.56,.67]], center: [.55,.54], gain: 1.18 },
  { name: '安全出口标识处', floor: 3, hint: '从长走廊向左，转向绿色标识下的灰色双扇门。', action: '左转到防火门', arrow: '←', points: [[.49,.64],[.44,.645],[.38,.65],[.31,.65]], center: [.43,.53], gain: 1.18 },
  { name: '备用通道防火门', floor: 3, hint: '视频从灰色双扇防火门进入楼梯间。', action: '穿过防火门', arrow: '›', points: [[.49,.584]], center: [.49,.54], gain: 1.11 },
  { name: '三层楼梯入口', floor: 3, hint: '从扶手右侧下楼，抵达窗边平台后沿扶手向左折返。', action: '下楼并在窗边左转', arrow: '↶', points: [[.47,.545],[.51,.57],[.55,.60],[.60,.634]], center: [.56,.55], gain: 1.22 },
  { name: '下行至二层平台', floor: 2, hint: '下到标有 2F 的平台后向左转，沿楼梯继续下行。', action: '二层平台左转', arrow: '←', points: [[.48,.565],[.51,.60],[.54,.64],[.57,.68]], center: [.53,.56], gain: 1.15 },
  { name: '二层下行楼梯', floor: 2, hint: '下到窗边平台，绕扶手向左折返，继续下行。', action: '窗边左转继续下楼', arrow: '↶', points: [[.47,.515],[.51,.55],[.55,.58],[.60,.615]], center: [.56,.54], gain: 1.12 },
  { name: '下行至一层平台', floor: 1, hint: '沿右侧楼梯下行，到达带 1F 标识的灰色双扇门。', action: '下楼到一层防火门', arrow: '↓', points: [[.46,.51],[.49,.56],[.52,.59],[.56,.63]], center: [.52,.54], gain: 1.19 },
  { name: '一层防火门', floor: 1, hint: '按视频路线穿过 1F 灰色双扇门，进入一层走廊。', action: '穿过一层防火门', arrow: '›', points: [[.686,.59]], center: [.59,.52], gain: 1.24 },
  { name: '一层走廊 · 10113 门口', floor: 1, hint: '到达视频中的最后一个点位。', action: '返回起点', points: [], center: [.40,.51], gain: 1.13 }
].map((point,index) => ({ file: String(index+1).padStart(2,'0'), zoom: 1, ...point }));

const surface = $('pano');
const projection = $('projection');
const photoTone = $('photo-tone').querySelectorAll('feComponentTransfer > *');
const photoLayer = document.createElement('img');
photoLayer.alt = '';
photoLayer.draggable = false;
projection.append(photoLayer);
projection.hidden = false;

const camera = { yaw: 0, pitch: 0, zoom: 1 };
const target = { ...camera };
const photos = new Map();
const cleaned = new Set(['01', '02', '04', '12']);
const pointers = new Map();
const markers = Array.from({ length: 3 }, () => {
  const arrow = document.createElement('span');
  arrow.className = 'marker';
  arrow.textContent = '▲';
  $('markers').append(arrow);
  return arrow;
});

let current = 0;
let request = 0;
let busy = false;
let dirty = true;
let sourcePhoto;
const halfHeight = Math.tan(rad(35));

function basis(yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const p = Math.cos(pitch), q = Math.sin(pitch);
  return [[c, 0, -s], [-s * q, p, -c * q], [s * p, q, c * p]];
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function scale(zoom) {
  const ratio = projection.clientWidth / Math.max(1, projection.clientHeight);
  const halfWidth = halfHeight * sourcePhoto.width / sourcePhoto.height;
  const least = Math.min(halfHeight, halfWidth / ratio);
  const vertical = least * .80 / zoom;
  return [vertical * ratio, vertical, halfWidth];
}

function inside(yaw, pitch, zoom) {
  const [x, y, halfWidth] = scale(zoom);
  const [right, up, forward] = basis(yaw, pitch);
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      const [vx, vy, vz] = forward.map((f, i) => f + right[i] * k * x + up[i] * j * y);
      if (vz <= 0 || Math.abs(vx / vz) > halfWidth * .997 || Math.abs(vy / vz) > halfHeight * .997) return false;
    }
  }
  return true;
}

function bound(from, to, zoom) {
  if (inside(to.yaw, to.pitch, zoom)) return to;
  let low = 0, high = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (low + high) / 2;
    const yaw = from.yaw + (to.yaw - from.yaw) * mid;
    const pitch = from.pitch + (to.pitch - from.pitch) * mid;
    if (inside(yaw, pitch, zoom)) low = mid;
    else high = mid;
  }
  return { yaw: from.yaw + (to.yaw - from.yaw) * low, pitch: from.pitch + (to.pitch - from.pitch) * low };
}

const center = { yaw: 0, pitch: 0 };

function setPreset(snap = false) {
  if (!sourcePhoto) return;
  const station = stations[current];
  const [u, v] = station.center;
  const ratio = sourcePhoto.width / sourcePhoto.height;
  const x = (u * 2 - 1) * halfHeight * ratio;
  const y = (1 - v * 2) * halfHeight;
  const requested = { yaw: Math.atan(x), pitch: Math.atan(y / Math.hypot(1, x)) };
  Object.assign(target, bound(center, requested, station.zoom), { zoom: station.zoom });
  $('heading-coverage').textContent = '实拍范围';
  if (snap) Object.assign(camera, target);
  dirty = true;
}

function paint(axes, x, y, halfWidth) {
  const depth = projection.clientHeight / (y * 2);
  projection.style.perspective = depth + 'px';
  const [cr, cu, cf] = axes;
  const land = i => [cr[i], -cu[i], -cf[i]];
  const right = land(0);
  const down = land(1).map(value => -value);
  const normal = land(2).map(value => -value);
  const move = land(2).map(value => value * depth);
  move[2] += depth;
  const width = 2 * depth * halfWidth, height = 2 * depth * halfHeight;
  Object.assign(photoLayer.style, {
    width: width + 'px', height: height + 'px',
    marginLeft: -width / 2 + 'px', marginTop: -height / 2 + 'px',
    transform: 'matrix3d(' + [...right, 0, ...down, 0, ...normal, 0, ...move, 1].join(',') + ')'
  });
}

function locate(element, uv, axes, x, y, halfWidth, layout) {
  if (!uv) { element.hidden = true; return false; }
  const [u, v] = uv;
  const ray = [(2*u-1)*halfWidth, (1-2*v)*halfHeight, 1];
  const z = dot(ray,axes[2]);
  const left = dot(ray,axes[0]) / (z*x);
  const top = dot(ray,axes[1]) / (z*y);
  const {viewport, panel} = layout;
  const screenX = viewport.left + (left + 1) * viewport.width / 2;
  const screenY = viewport.top + (1 - top) * viewport.height / 2;
  const obscured = screenX > panel.left - 22 && screenX < panel.right + 22 && screenY > panel.top - 23;
  element.hidden = z <= 0 || Math.abs(left) > .94 || Math.abs(top) > .94 || obscured;
  if (element.hidden) return false;
  element.style.left = screenX + 'px';
  element.style.top = screenY + 'px';
  return true;
}

function loadPhoto(file) {
  if (!photos.has(file)) {
    const photo = new Image();
    photo.src = './assets/photo-' + (cleaned.has(file) ? 'clean-' : '') + file + '.webp';
    photos.set(file, photo.decode().then(() => photo).catch(error => {
      photos.delete(file);
      throw error;
    }));
  }
  const pending = photos.get(file);
  photos.delete(file);
  photos.set(file, pending);
  if (photos.size > 4) photos.delete(photos.keys().next().value);
  return pending;
}

const wait = ms => new Promise(resolve => setTimeout(resolve, reduced.matches ? 0 : ms));

async function go(index, { animate = true } = {}) {
  const token = ++request;
  const station = stations[index];
  busy = true;
  $('load-error').hidden = true;
  const inPlace = sourcePhoto && station.file === stations[current].file;
  if (animate && !inPlace) $('shade').classList.add('active');
  try {
    const [photo] = await Promise.all([loadPhoto(station.file), wait(animate && !inPlace ? 155 : 0)]);
    if (token !== request) return;
    sourcePhoto = photo;
    photoLayer.src = photo.src;
    photoTone.forEach(channel => channel.setAttribute('exponent', String(1 / station.gain)));
    current = index;
    setPreset(!inPlace);
    $('hotspot').hidden = true;
    updateUi();
    [stations[index - 1], stations[index + 1]].filter(Boolean).forEach(item => loadPhoto(item.file).catch(() => {}));
  } catch {
    if (token !== request) return;
    $('load-error').hidden = false;
    $('retry').onclick = () => go(index, { animate: false });
  } finally {
    if (token === request) {
      busy = false;
      $('shade').classList.remove('active');
      dirty = true;
    }
  }
}

function updateUi() {
  const station = stations[current];
  $('station').textContent = station.name;
  $('instruction').textContent = station.hint;
  $('progress').textContent = '路线体验 ' + (current + 1) + ' / ' + stations.length;
  $('level').textContent = station.floor + 'F 楼层定位';
  $('floor-ref').hidden = station.floor !== 3;
  if (station.floor === 3) {
    const points = [[1156, 937], [1156, 890], [1205, 892], [1325, 894], [1410, 896], [1430, 877], [1430, 852]];
    $('map-dot').setAttribute('cx', points[current][0]);
    $('map-dot').setAttribute('cy', points[current][1]);
  }
  $('level-strip').hidden = station.floor === 3;
  for (const label of $('level-strip').querySelectorAll('b')) label.classList.toggle('current', label.textContent === station.floor + 'F');
  $('back').hidden = current === 0;
  $('next').textContent = station.action;
  $('hotspot').setAttribute('aria-label', station.action);
  $('hotspot').firstElementChild.textContent = station.arrow || '';
  $('original-image').alt = station.name;
  [...$('stops').querySelectorAll('button')].forEach((button, index) => {
    if (index === current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}

function next() {
  if (!busy) go((current + 1) % stations.length);
}

function draw() {
  requestAnimationFrame(draw);
  const movement = Math.abs(camera.yaw - target.yaw) + Math.abs(camera.pitch - target.pitch) + Math.abs(camera.zoom - target.zoom);
  if (!sourcePhoto || (!dirty && movement < .0001)) return;
  dirty = false;
  for (const key of Object.keys(camera)) camera[key] += (target[key] - camera[key]) * (reduced.matches ? 1 : .23);
  // Limit every rendered frame, including intermediate zoom and viewpoint transitions.
  if (!inside(camera.yaw, camera.pitch, camera.zoom)) {
    Object.assign(camera, bound(center, camera, camera.zoom));
  }
  const [x,y,halfWidth] = scale(camera.zoom);
  const axes = basis(camera.yaw, camera.pitch);
  paint(axes, x, y, halfWidth);
  const station = stations[current];
  const points = station.points;
  const layout = { viewport: projection.getBoundingClientRect(), panel: $('task-panel').getBoundingClientRect() };
  const position = (element, point) => locate(element, point, axes, x, y, halfWidth, layout);
  const hotspot = $('hotspot');
  hotspot.hidden = true;
  const lastVisible = points.findLastIndex(point => position(hotspot, point));
  markers.forEach((arrow, index) => {
    position(arrow, index < lastVisible ? points[index] : null);
    arrow.style.rotate = station.arrow === '→' ? '90deg' : station.arrow === '←' ? '-90deg' : '0deg';
  });
}

function zoom(multiplier) {
  if (!sourcePhoto) return;
  target.zoom = clamp(target.zoom * multiplier, .86, 2.6);
  const fitted = bound(center, target, target.zoom);
  Object.assign(target, fitted);
  $('heading-coverage').textContent = '实拍范围';
  dirty = true;
}

function move(dx, dy) {
  if (!sourcePhoto) return;
  const [x, y] = scale(target.zoom);
  const yawStep = 2 * Math.atan(x) / Math.max(1, projection.clientWidth);
  const pitchStep = 2 * Math.atan(y) / Math.max(1, projection.clientHeight);
  const yaw = clamp(target.yaw - dx * yawStep, -Math.PI / 2, Math.PI / 2);
  const pitch = clamp(target.pitch + dy * pitchStep, -Math.PI / 2, Math.PI / 2);
  // Fit each axis separately so another direction remains draggable at the edge.
  const horizontal = bound(target, { yaw, pitch: target.pitch }, target.zoom);
  const vertical = bound(horizontal, { yaw: horizontal.yaw, pitch }, target.zoom);
  Object.assign(target, vertical);
  const atEdge = Math.abs(yaw - target.yaw) + Math.abs(pitch - target.pitch) > .001;
  $('heading-coverage').textContent = atEdge ? '已到实拍边界' : '实拍范围';
}
const distance = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);
surface.addEventListener('pointerdown', event => {
  if (event.button !== 0 || pointers.size >= 2) return;
  surface.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
});
surface.addEventListener('pointermove', event => {
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  const oldDistance = pointers.size === 2 ? distance([...pointers.values()]) : 0;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 1) move(event.clientX - previous.x, event.clientY - previous.y);
  else if (oldDistance > 0) zoom(distance([...pointers.values()]) / oldDistance);
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => {
  surface.addEventListener(type, event => pointers.delete(event.pointerId));
});
surface.addEventListener('wheel', event => {
  event.preventDefault();
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? projection.clientHeight : 1);
  zoom(Math.exp(-clamp(delta, -180, 180) * .0017));
}, { passive: false });
surface.addEventListener('keydown', event => {
  const actions = {
    ArrowLeft: () => move(60, 0), ArrowRight: () => move(-60, 0),
    ArrowUp: () => move(0, 60), ArrowDown: () => move(0, -60),
    '+': () => zoom(1.2), '=': () => zoom(1.2), '-': () => zoom(1 / 1.2),
    Enter: next, Home: () => setPreset()
  };
  if (!actions[event.key]) return;
  event.preventDefault();
  actions[event.key]();
});
addEventListener('resize', () => setPreset(true));
new ResizeObserver(() => { dirty = true; }).observe($('task-panel'));

$('reset').onclick = () => setPreset(true);
$('show-original').onclick = () => {
  if (!sourcePhoto) return;
  $('original-image').src = sourcePhoto.src;
  $('original').showModal();
};
$('restart').onclick = () => go(0);
$('sound').onclick = async () => {
  const audio = $('ambience');
  if (audio.paused) {
    audio.volume = .25;
    await audio.play().catch(() => {});
  } else audio.pause();
  $('sound').setAttribute('aria-pressed', String(!audio.paused));
  $('sound').textContent = audio.paused ? '▷ 声音' : '◉ 声音';
};
$('zoom-in').onclick = () => zoom(1.2);
$('zoom-out').onclick = () => zoom(1 / 1.2);
$('back').onclick = () => { if (!busy && current > 0) go(current - 1); };
$('next').onclick = $('hotspot').onclick = next;
$('fold').onclick = () => {
  const body = $('mini-body');
  body.hidden = !body.hidden;
  $('fold').textContent = body.hidden ? '+' : '−';
  $('fold').setAttribute('aria-label', body.hidden ? '展开楼层定位' : '收起楼层定位');
  $('fold').setAttribute('aria-expanded', String(!body.hidden));
};
$('map-open').onclick = $('route-open').onclick = () => $('map').showModal();
stations.forEach((station, index) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = station.floor + 'F · ' + station.name;
  button.onclick = () => { $('map').close(); go(index); };
  item.append(button);
  $('stops').append(item);
});
updateUi();
$('hotspot').hidden = true;
requestAnimationFrame(draw);
go(0, { animate: false });
