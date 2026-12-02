"use strict";

const byId = id => document.getElementById(id);
const asset = name => "assets/" + name;
const stage = byId("stage");
const sceneImage = byId("scene-image");
const walkCanvas = byId("walk-canvas");
const hotspotLayer = byId("hotspots");
const actionButton = byId("scene-action");
const angleControls = byId("angle-controls");
const panoramaControls = byId("panorama-controls");
const itemDialog = byId("item");
const originalDialog = byId("original");

const scenes = {
  entry: {
    title: "右白门内侧",
    image: "route-entry.png",
    alt: "从右白门进入，面向通行闸机与灰门",
    action: {label: "穿过闸机", icon: "route", next: "gray"}
  },
  gray: {
    title: "灰门内侧",
    image: "entrance.jpg",
    alt: "穿过闸机后，正面看到通往室外的两片灰帘",
    action: {label: "打开灰门", icon: "door", next: "outside"},
    angle: true
  },
  left: {
    title: "灰门内侧 · 左侧",
    image: "desk-curtain-clear.png",
    alt: "从灰门前侧看灰帘、闸机和远处的考勤大屏",
    angle: true
  },
  right: {
    title: "灰门内侧 · 右侧",
    image: "desk-angle.jpg",
    alt: "从灰门前看向右侧的值班台、墙上公示与闸机",
    action: {label: "值班台 · 360° 环视", icon: "look", next: "desk"},
    angle: true
  },
  outside: {
    title: "室外",
    image: "route-outside-clear.png",
    alt: "灰门外的安全集合地点实景"
  }
};

const items = {
  reader: ["闸机通行终端", "item-reader.png", "蓝屏终端立在不锈钢闸机上方。沿着并排的闸机看过去，可以辨认玻璃门翼和通行区域。"],
  notice: ["晚出晚归与安全管理公示", "notice-rules.jpg", "墙上的两张公示分别介绍学生公寓晚出晚归管理和安全管理。可以放大查看原件中的条文和流程图。"],
  keys: ["学生公寓钥匙管理制度", "notice-keys.jpg", "这组公示包括钥匙管理制度，以及学生和工作人员各自的借用、补配流程图。"],
  board: ["移动公示板", "notice-board.jpg", "公示板立在两扇白门之间，板上张贴了多份通知，右下角有粉色的公共洗衣机使用提示。"],
  display: ["考勤大屏", "display-close.jpg", "考勤大屏挂在右白门旁的侧墙上，展示公寓在寝和出入统计。照片中的个人信息区域已作模糊处理。"],
  desk: ["值班台", "item-desk.png", "值班台位于闸机一侧。站到台旁转身，可以看到靠墙工作区、闸机和对面的白门。"]
};

let focusedPin = null;
let shownItem = "";
let sceneAnimation = null;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const photoWalk = createPhotoWalk({stage, canvas: walkCanvas, hotspots: hotspotLayer, onItem: openItem});

function showScene(view, {focus = true} = {}) {
  const scene = scenes[view];
  if (stage.dataset.view === "desk") {
    photoWalk.stop();
    hotspotLayer.replaceChildren();
  }
  sceneAnimation?.cancel();
  stage.dataset.view = view;
  byId("location").textContent = scene.title;
  sceneImage.src = asset(scene.image);
  sceneImage.alt = scene.alt;
  sceneImage.hidden = false;
  walkCanvas.hidden = true;
  panoramaControls.hidden = true;
  angleControls.hidden = !scene.angle;
  for (const button of angleControls.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.angle === view));
  }
  actionButton.hidden = !scene.action;
  if (scene.action) {
    byId("action-text").textContent = scene.action.label;
    byId("action-icon").setAttribute("href", "#i-" + scene.action.icon);
  }

  byId("arrival").hidden = view !== "outside";
  if (focus) {
    if (view === "outside") byId("arrival-title").focus({preventScroll: true});
    else if (scene.action) actionButton.focus({preventScroll: true});
    else angleControls.querySelector('[aria-pressed="true"]').focus({preventScroll: true});

    if (!reducedMotion.matches) {
      const shift = view === "left" ? 9 : view === "right" ? -9 : 0;
      sceneAnimation = sceneImage.animate([
        {opacity: .75, transform: `translateX(${shift}px)`},
        {opacity: 1, transform: "translateX(0)"}
      ], {duration: 240, easing: "ease-out"});
    }
  }
}

function enterDesk() {
  sceneAnimation?.cancel();
  stage.dataset.view = "desk";
  byId("location").textContent = "值班台 · 360° 环视";
  actionButton.hidden = true;
  angleControls.hidden = true;
  walkCanvas.hidden = false;
  panoramaControls.hidden = false;
  const status = byId("desk-status");
  status.textContent = "正在加载";
  photoWalk.enter("desk", () => {
    sceneImage.hidden = true;
    status.textContent = "左右拖动环视";
  }, () => {
    walkCanvas.hidden = true;
    status.textContent = "环视加载失败";
  });
  byId("close-panorama").focus({preventScroll: true});
}

actionButton.addEventListener("click", () => {
  const {next} = scenes[stage.dataset.view].action;
  if (next === "desk") enterDesk();
  else showScene(next);
});

for (const button of angleControls.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    if (stage.dataset.view !== button.dataset.angle) showScene(button.dataset.angle);
  });
}
byId("close-panorama").addEventListener("click", () => showScene("gray"));
byId("desk-left").addEventListener("click", () => photoWalk.turn(-.32));
byId("desk-right").addEventListener("click", () => photoWalk.turn(.32));
byId("restart").addEventListener("click", () => showScene("entry"));

const fullscreen = byId("fullscreen");
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener("click", () => {
  const result = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
  result?.catch(() => {});
});

function openItem(key, button) {
  const [title, image, description] = items[key];
  focusedPin = button;
  shownItem = key;
  byId("read-original").hidden = !["notice", "keys", "board", "display"].includes(key);
  byId("item-image").src = asset(image);
  byId("item-image").alt = title;
  byId("item-title").textContent = title;
  byId("item-text").textContent = description;
  itemDialog.showModal();
  byId("dismiss").focus();
}

byId("read-original").addEventListener("click", () => {
  const [title, image] = items[shownItem];
  byId("original-title").textContent = title;
  byId("original-image").src = asset(image);
  byId("original-image").alt = title;
  originalDialog.showModal();
  originalDialog.querySelector(".original-scroll").scrollTo(0, 0);
  byId("close-original").focus();
});
byId("close-original").addEventListener("click", () => originalDialog.close());
for (const id of ["dismiss", "close-item"]) byId(id).addEventListener("click", () => itemDialog.close());
itemDialog.addEventListener("click", event => {
  if (event.target !== itemDialog) return;
  const rect = itemDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) itemDialog.close();
});
itemDialog.addEventListener("close", () => focusedPin?.focus({preventScroll: true}));

const rotation = {ArrowLeft: -.18, ArrowRight: .18};
window.addEventListener("keydown", event => {
  if (stage.dataset.view !== "desk" || event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
  if (Object.hasOwn(rotation, event.key)) {
    event.preventDefault();
    photoWalk.turn(rotation[event.key]);
  } else if (event.key === "Escape" && !document.fullscreenElement) {
    showScene("gray");
  }
});
new ResizeObserver(photoWalk.render).observe(stage);

for (const {image} of Object.values(scenes).slice(1)) {
  new Image().src = asset(image);
}
