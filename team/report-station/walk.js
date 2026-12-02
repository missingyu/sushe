"use strict";

function createPhotoWalk({stage, canvas, hotspots, onItem}) {
  const {start, views} = window.walkStations.desk;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const degrees = 180 / Math.PI;
  let heading = start;
  let activeView = null;
  let tracking = null;
  let imageRequest;
  let loadedViews;
  let context;
  let visibleView;
  let fade;
  let ignoreUntil = 0;

  function loadImage(name) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("打不开值班台环视素材 " + name));
      image.src = "assets/" + name;
    });
  }

  function loadViews() {
    if (!imageRequest) {
      imageRequest = Promise.all(views.map(async view => ({
        view,
        photo: await loadImage(view.image)
      }))).catch(error => {
        imageRequest = null;
        throw error;
      });
    }
    return imageRequest;
  }

  function showPins(view, photo, source, frame) {
    for (const button of hotspots.children) {
      const [px, py] = button.coordinates;
      const x = frame.x + (px * photo.width - source.x) * frame.scale;
      const y = frame.y + (py * photo.height - source.y) * frame.scale;
      button.hidden = button.view !== view ||
        x < frame.x + 24 || x > frame.x + frame.width - 24 ||
        y < frame.y + 24 || y > frame.y + frame.height - 24;
      button.style.left = x + "px";
      button.style.top = y + "px";
    }
  }

  function render() {
    if (!activeView || !loadedViews || !context) return;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2, 3200 / width, 2200 / height);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = "#222620";
    context.fillRect(0, 0, width, height);

    // The turn follows the real photo order. Overlaps stay in separate frames so
    // changes in shooting angle cannot bend walls or duplicate nearby furniture.
    const current = loadedViews.find(({view}) => heading < view.to);
    const {view, photo} = current;
    const [left, top, right, bottom] = view.crop;
    const cropHeight = (bottom - top) * photo.height;
    const cropWidth = (right - left) * photo.width;
    const maxHeight = Math.min(...loadedViews.map(({view, photo}) => (view.crop[3] - view.crop[1]) * photo.height));
    const frameHeight = Math.min(height * .72, maxHeight * 1.12);
    const scale = frameHeight / cropHeight;
    const frameWidth = Math.min(width, frameHeight * 2.35, cropWidth * scale * .87);
    const frame = {
      x: (width - frameWidth) / 2,
      y: (height - frameHeight) / 2,
      width: frameWidth,
      height: frameHeight,
      scale
    };
    const sourceWidth = frame.width / scale;
    const progress = (heading - view.from) / (view.to - view.from);
    const sourceX = left * photo.width + progress * (cropWidth - sourceWidth);
    const sourceY = top * photo.height;

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(photo, sourceX, sourceY, sourceWidth, cropHeight, frame.x, frame.y, frame.width, frame.height);

    if (visibleView && visibleView !== view && !reducedMotion.matches) {
      fade?.cancel();
      fade = canvas.animate?.([{opacity: .77}, {opacity: 1}], {duration: 140, easing: "ease-out"});
    }
    visibleView = view;

    showPins(view, photo, {x: sourceX, y: sourceY}, frame);
  }

  function enter(id, onReady, onError) {
    if (id !== "desk") return;
    const session = {};
    activeView = session;
    heading = start;
    visibleView = null;
    ignoreUntil = 0;
    hotspots.replaceChildren();
    for (const view of views) {
      for (const point of view.points) {
        const button = document.createElement("button");
        button.type = "button";
        button.view = view;
        button.coordinates = point.at;
        button.className = "pin walk-pin";
        button.hidden = true;
        button.setAttribute("aria-label", point.label);
        button.title = point.label;
        button.innerHTML = '<svg aria-hidden="true"><use href="#i-expand"/></svg>';
        button.addEventListener("click", () => {
          if (performance.now() >= ignoreUntil) onItem(point.item, button);
        });
        hotspots.append(button);
      }
    }

    loadViews().then(photos => {
      if (activeView !== session) return;
      loadedViews = photos;
      context ??= canvas.getContext("2d", {alpha: false});
      if (!context) throw new Error("Canvas 2D is unavailable");
      render();
      onReady?.();
    }).catch(error => {
      if (activeView !== session) return;
      stop();
      onError?.(error);
    });
  }

  function stop() {
    activeView = null;
    fade?.cancel();
    const pointer = tracking;
    tracking = null;
    if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    stage.classList.remove("dragging");
    hotspots.replaceChildren();
  }

  function turn(deltaYaw) {
    if (!activeView) return;
    heading = ((heading + deltaYaw * degrees) % 360 + 360) % 360;
    render();
  }

  canvas.addEventListener("pointerdown", event => {
    if (!activeView || tracking || event.button !== 0) return;
    tracking = {id: event.pointerId, x: event.clientX};
    canvas.setPointerCapture(event.pointerId);
    stage.classList.add("dragging");
  });
  canvas.addEventListener("pointermove", event => {
    if (tracking?.id !== event.pointerId) return;
    const dx = event.clientX - tracking.x;
    tracking.x = event.clientX;
    const circle = Math.min(1150, Math.max(530, stage.clientWidth * 1.85));
    turn(-dx * 2 * Math.PI / circle);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, event => {
      if (tracking?.id !== event.pointerId) return;
      tracking = null;
      ignoreUntil = performance.now() + 130;
      stage.classList.remove("dragging");
    });
  }

  return {enter, stop, render, turn};
}
