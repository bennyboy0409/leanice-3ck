const rest = { x: 0, y: 0, yaw: 0, scale: 1, opacity: 1, lift: 0 };
const turn = Math.PI * 2;

export function createStageMotion() {
  return {
    shown: null,
    phase: "rest",
    direction: 1,
    started: 0,
    pose: rest,
    from: rest,
  };
}

function start(state, phase, now, direction = state.direction) {
  state.from = state.pose;
  state.phase = phase;
  state.direction = direction;
  state.started = now;
}

function arrive(progress, direction, opening) {
  const remaining = (1 - progress) ** 2.5;
  const landing = progress < 0.65
    ? -34 * (1 - progress / 0.65) ** 2
    : -8 * Math.sin(Math.PI * (progress - 0.65) / 0.35);

  return {
    x: direction * (opening ? 26 : 60) * remaining,
    y: landing,
    yaw: direction * -turn * remaining,
    scale: 1 - remaining * 0.11,
    opacity: opening ? 1 : Math.min(1, progress * 10),
    lift: 0.36 * remaining,
  };
}

export function sampleStage(state, now, request, assetReady, visible) {
  if (!state.shown) {
    if (!assetReady || !visible) return false;
    state.shown = request.id;
    start(state, "intro", now, request.direction);
  }

  const canSwitch = assetReady && request.id !== state.shown;
  if (state.phase === "exit" && !canSwitch) start(state, "settle", now);
  if (canSwitch && state.phase !== "exit") start(state, "exit", now, request.direction);

  const elapsed = now - state.started;
  if (state.phase === "exit") {
    const progress = Math.min(1, elapsed / 135);
    if (progress === 1) {
      state.shown = request.id;
      start(state, "enter", now, request.direction);
      state.pose = arrive(0, state.direction, false);
    } else {
      const slide = progress ** 2;
      state.pose = {
        ...state.from,
        x: state.from.x + state.direction * -48 * slide,
        y: state.from.y - 8 * slide,
        yaw: state.from.yaw + state.direction * 0.95 * slide,
        scale: state.from.scale - 0.035 * slide,
        opacity: state.from.opacity * (1 - slide),
      };
    }
  } else if (state.phase === "intro" || state.phase === "enter") {
    const opening = state.phase === "intro";
    const progress = Math.min(1, elapsed / (opening ? 870 : 680));
    state.pose = progress === 1 ? rest : arrive(progress, state.direction, opening);
    if (progress === 1) state.phase = "rest";
  } else if (state.phase === "settle") {
    const progress = Math.min(1, elapsed / 210);
    const remaining = (1 - progress) ** 3;
    const { x, y, yaw, scale, opacity, lift } = state.from;
    state.pose = {
      x: x * remaining,
      y: y * remaining,
      yaw: yaw * remaining,
      scale: 1 + (scale - 1) * remaining,
      opacity: 1 + (opacity - 1) * remaining,
      lift: lift * remaining,
    };
    if (progress === 1) state.phase = "rest";
  }

  return state.phase !== "rest";
}

export function applyStagePose(layer, stage, tilt = 0) {
  const { x, y, scale, opacity } = stage.pose;
  layer.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateX(${tilt.toFixed(2)}deg)`;
  layer.style.opacity = opacity.toFixed(3);
  if (layer.dataset.phase !== stage.phase) layer.dataset.phase = stage.phase;
}
