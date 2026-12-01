import { useEffect, useLayoutEffect, useRef } from "react";
import { mixes } from "../mixes";
import { applyStagePose, createStageMotion, sampleStage } from "../stage-motion";

const columns = 6;
const rows = 4;
const tileSize = 480;
const frameCount = columns * rows;
const fullTurn = 2 * Math.PI;
const atlases = new Map(mixes.map((mix) => [mix.id, mix.spin]));

async function loadAtlas(id) {
  const image = new Image();
  image.src = atlases.get(id);
  await image.decode();
  return { id, image };
}

export default function SpriteScene({ mix, direction, motion, hero, onReady }) {
  const canvas = useRef(null);
  const desired = useRef({ id: mix.id, direction });

  useLayoutEffect(() => {
    desired.current = { id: mix.id, direction };
    motion.current.invalidate?.();
  }, [mix, direction, motion]);

  useEffect(() => {
    const controls = motion.current;
    const layer = canvas.current;
    const heroElement = hero.current;
    const context = layer.getContext("2d");
    if (!context) return;

    const stage = createStageMotion();
    let yaw = 0;
    let scroll = 0;
    let lastFrameTime = 0;
    let ready = false;
    let disposed = false;
    let frameRequest = 0;
    let loadSequence = 0;
    let drawnFrame = -1;
    let targetMix = null;
    let displayed = null;
    let upcoming = null;
    let previous = null;

    function requestPaint() {
      if (!frameRequest) frameRequest = requestAnimationFrame(paint);
    }

    function prepare(id) {
      const sequence = ++loadSequence;
      if (displayed?.id === id) {
        upcoming = displayed;
        return;
      }
      if (previous?.id === id) {
        upcoming = previous;
        return;
      }
      upcoming = null;
      loadAtlas(id).then((atlas) => {
        if (disposed || sequence !== loadSequence) return;
        upcoming = atlas;
        requestPaint();
      }).catch(() => {
        if (!disposed && sequence === loadSequence) {
          ready = false;
          onReady(false);
        }
      });
    }

    function paint(now) {
      frameRequest = 0;
      const request = desired.current;
      if (targetMix !== request.id) {
        targetMix = request.id;
        prepare(targetMix);
      }

      const animating = sampleStage(stage, now, request, upcoming?.id === request.id, controls.visible);
      if (!stage.shown) return;
      if (displayed?.id !== stage.shown) {
        previous = displayed;
        displayed = upcoming;
        drawnFrame = -1;
        yaw = controls.yaw + scroll;
      }

      const step = Math.min((now - lastFrameTime) / 1000, 1 / 25);
      const target = controls.yaw + scroll;
      yaw += (target - yaw) * (1 - Math.exp(-19 * step));
      lastFrameTime = now;
      const rotation = Math.round((yaw + stage.pose.yaw) / fullTurn * frameCount);
      const frame = ((rotation % frameCount) + frameCount) % frameCount;
      if (frame !== drawnFrame) {
        const left = (frame % columns) * tileSize;
        const top = Math.floor(frame / columns) * tileSize;
        context.clearRect(0, 0, tileSize, tileSize);
        context.drawImage(displayed.image, left, top, tileSize, tileSize, 0, 0, tileSize, tileSize);
        drawnFrame = frame;
      }
      applyStagePose(layer, stage, controls.vertical * 48);

      if (!ready && displayed.id === targetMix) {
        ready = true;
        onReady(true);
      }
      if (animating || Math.abs(yaw - target) > 0.001) requestPaint();
    }

    function onScroll() {
      const progress = Math.max(0, Math.min(1, -heroElement.getBoundingClientRect().top / 480));
      scroll = progress * 0.28;
      heroElement.style.setProperty("--statue-shift", `${progress * 23}px`);
      requestPaint();
    }

    controls.invalidate = requestPaint;
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      disposed = true;
      if (controls.invalidate === requestPaint) controls.invalidate = null;
      window.removeEventListener("scroll", onScroll);
      heroElement.style.removeProperty("--statue-shift");
      if (frameRequest) cancelAnimationFrame(frameRequest);
    };
  }, [hero, motion, onReady]);

  return <canvas className="product-spin" width={tileSize} height={tileSize} ref={canvas} aria-hidden="true" />;
}
