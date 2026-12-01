import { Component, useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";
import { mixes } from "../mixes";

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function supportsWebGL() {
  try {
    return "WebGL2RenderingContext" in window
      && Boolean(document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: false }));
  } catch {
    return false;
  }
}

export default function Showcase() {
  const [{ index: selected, direction }, setSelection] = useState({ index: 0, direction: 1 });
  const [renderer, setRenderer] = useState(null);
  const [ready, setReady] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [dragging, setDragging] = useState(false);
  const hero = useRef(null);
  const viewingArea = useRef(null);
  const drag = useRef(null);
  const tabButtons = useRef([]);
  const motion = useRef({ yaw: 0, vertical: 0, visible: false, invalidate: null });
  const mix = mixes[selected];
  const Viewer = renderer?.View;

  const loadSpriteFallback = useCallback(() => {
    setReady(false);
    setRenderer(null);
    import("./SpriteScene").then(({ default: View }) => {
      setRenderer({ kind: "frames", View });
    }).catch(() => setReady(false));
  }, []);

  useEffect(() => {
    const preferences = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stopped = false;
    let visible = false;
    let requested = false;

    const load = async () => {
      if (!visible || preferences.matches || requested) return;
      requested = true;
      const canRender = supportsWebGL();
      try {
        const scene = canRender ? await import("./ProductScene") : await import("./SpriteScene");
        if (!stopped) setRenderer({ kind: canRender ? "webgl" : "frames", View: scene.default });
      } catch {
        if (!stopped && canRender) loadSpriteFallback();
      }
    };
    const syncPreference = () => {
      setReduceMotion(preferences.matches);
      if (preferences.matches) {
        setReady(false);
        motion.current.yaw = 0;
      }
      void load();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void load();
    }, { rootMargin: "200px 0px" });
    const entrance = new IntersectionObserver(([entry]) => {
      motion.current.visible = entry.isIntersecting && entry.intersectionRatio >= 0.2;
      motion.current.invalidate?.();
    }, { threshold: 0.2 });
    observer.observe(viewingArea.current);
    entrance.observe(viewingArea.current);
    syncPreference();
    preferences.addEventListener("change", syncPreference);
    return () => {
      stopped = true;
      observer.disconnect();
      entrance.disconnect();
      preferences.removeEventListener("change", syncPreference);
    };
  }, [loadSpriteFallback]);

  function resetCupRotation() {
    motion.current.yaw = 0;
    motion.current.vertical = 0;
    motion.current.invalidate?.();
  }

  function selectMix(index, step) {
    resetCupRotation();
    setSelection((current) => current.index === index ? current : {
      index,
      direction: step ?? Math.sign(index - current.index),
    });
  }

  function stepMix(step) {
    resetCupRotation();
    setSelection((current) => ({
      index: (current.index + step + mixes.length) % mixes.length,
      direction: step,
    }));
  }

  function changeTab(event) {
    const keys = {
      ArrowLeft: (selected - 1 + mixes.length) % mixes.length,
      ArrowRight: (selected + 1) % mixes.length,
      Home: 0,
      End: mixes.length - 1,
    };
    const index = keys[event.key];
    if (typeof index !== "number") return;
    event.preventDefault();
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    selectMix(index, step);
    tabButtons.current[index]?.focus();
  }

  function startDrag(event) {
    if (!ready || event.button !== 0 || drag.current) return;
    drag.current = {
      id: event.pointerId,
      originX: event.clientX,
      originY: event.clientY,
      x: event.clientX,
      time: event.timeStamp,
      yaw: motion.current.yaw,
      velocity: 0,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const point = drag.current;
    if (!point || point.id !== event.pointerId) return;
    const dx = event.clientX - point.originX;
    const dy = event.clientY - point.originY;
    if (!point.moved && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy))) return;
    if (!point.moved) setDragging(true);
    point.moved = true;
    point.velocity = (event.clientX - point.x) / Math.max(8, event.timeStamp - point.time);
    point.x = event.clientX;
    point.time = event.timeStamp;
    motion.current.yaw = point.yaw + dx * 0.012;
    motion.current.vertical = Math.max(-0.16, Math.min(0.16, dy * 0.003));
    motion.current.invalidate?.();
  }

  function finishDrag(event) {
    const point = drag.current;
    if (!point || point.id !== event.pointerId) return;
    if (point.moved && event.type === "pointerup" && event.timeStamp - point.time < 70) {
      motion.current.yaw += Math.max(-0.7, Math.min(0.7, point.velocity * 0.36));
    }
    motion.current.vertical = 0;
    motion.current.invalidate?.();
    drag.current = null;
    setDragging(false);
  }

  function rotateByKey(event) {
    const rotation = { ArrowLeft: -0.33, ArrowRight: 0.33, Home: 0 }[event.key];
    if (typeof rotation !== "number" || !ready) return;
    event.preventDefault();
    motion.current.yaw = event.key === "Home" ? 0 : motion.current.yaw + rotation;
    motion.current.invalidate?.();
  }

  return (
    <section className="showcase" ref={hero} aria-labelledby="hero-title" style={{ "--accent": mix.accent, "--accent-rgb": mix.rgb }}>
      <div className="hero-artboard">
        <div className="hero-backdrop" aria-hidden="true">
          <picture className="statue">
            <source media="(max-width: 740px)" srcSet="/art/statue-small.webp" />
            <img src="/art/statue.webp" width="1440" height="960" alt="" fetchPriority="high" />
          </picture>
          <div className="statue-shade" />
          <div className="studio-light" />
        </div>

        <div className="hero-main page-width">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">Eis mit Protein</p>
            <h1 id="hero-title"><span>Eine Basis.</span><em>Dein Mix.</em></h1>
            <p className="hero-lede">Cremiges Eis, knuspriger Keks oder fruchtige Beeren. Entdecke die fünf LEANICE-Mixes der Junior Company 3CK.</p>
            <a className="button button-primary hero-cta" href="#mixes">
              Mixes entdecken <Icon name="down" size={19} />
            </a>
          </div>

          <div className="hero-visual" id="mixes" tabIndex={-1}>
            <div className="product-shadow" aria-hidden="true" />
            <div
              className={["product-window", ready && "is-interactive", dragging && "is-dragging"].filter(Boolean).join(" ")}
              id="mix-product"
              ref={viewingArea}
              data-viewer={ready && renderer ? renderer.kind : "poster"}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onLostPointerCapture={finishDrag}
              onKeyDown={rotateByKey}
              tabIndex={ready ? 0 : undefined}
              role={ready ? "group" : undefined}
              aria-label={ready ? "3D-Becher. Zum Drehen ziehen oder die Pfeiltasten verwenden. Pos1 setzt die Ansicht zurück." : undefined}
            >
              <div className={ready ? "product-posters is-hidden" : "product-posters"}>
                {mixes.map((option, index) => (
                  <img
                    key={option.id}
                    src={option.image}
                    width="960"
                    height="960"
                    className={index === selected ? "product-poster is-active" : "product-poster"}
                    alt={index === selected ? `LEANICE-Becher mit ${option.name}` : ""}
                    aria-hidden={index !== selected || ready}
                    fetchPriority={index === 0 ? "high" : "low"}
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding="async"
                    draggable="false"
                  />
                ))}
              </div>
              {Viewer && !reduceMotion && (
                <SceneBoundary key={renderer.kind} onError={renderer.kind === "webgl" ? loadSpriteFallback : () => setReady(false)}>
                  <Viewer hero={hero} motion={motion} mix={mix} direction={direction} onReady={setReady} onUnavailable={loadSpriteFallback} />
                </SceneBoundary>
              )}
            </div>
            <button className="mix-arrow mix-arrow-prev" type="button" onClick={() => stepMix(-1)} aria-label="Vorheriger Mix" aria-controls="mix-product mix-description">
              <Icon name="chevron-left" size={23} />
            </button>
            <button className="mix-arrow mix-arrow-next" type="button" onClick={() => stepMix(1)} aria-label="Nächster Mix" aria-controls="mix-product mix-description">
              <Icon name="chevron-right" size={23} />
            </button>
            <span className={ready ? "spin-hint is-visible" : "spin-hint"} aria-hidden="true">
              <Icon name="orbit" size={22} /> Zum Drehen ziehen
            </span>
          </div>
        </div>

      </div>

      <div className="mix-dock">
        <div className="mix-dock-inner page-width">
          <div className="mix-summary">
            <p className="eyebrow">Wähle einen Mix</p>
            <div role="tabpanel" id="mix-description" aria-labelledby={`mix-${mix.id}`} aria-live="polite">
              <p>{mix.description}</p>
              {mix.allergens && <p className="allergens">Allergene · {mix.allergens}</p>}
            </div>
          </div>
          <div className="mix-options" role="tablist" aria-label="LEANICE-Mixes">
            {mixes.map((option, index) => (
              <button
                className={index === selected ? "mix-option is-selected" : "mix-option"}
                style={{ "--swatch": option.accent, "--swatch-rgb": option.rgb }}
                id={`mix-${option.id}`}
                key={option.id}
                ref={(element) => { tabButtons.current[index] = element; }}
                type="button"
                role="tab"
                aria-selected={index === selected}
                aria-controls="mix-description"
                tabIndex={index === selected ? 0 : -1}
                onClick={() => selectMix(index)}
                onKeyDown={changeTab}
              >
                <img className="mix-thumb" src={option.thumbnail} width="104" height="144" alt="" loading="lazy" decoding="async" draggable="false" />
                <span className="mix-option-text"><strong>{option.name}</strong><small>{option.short}</small></span>
                <span className="mix-indicator" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
