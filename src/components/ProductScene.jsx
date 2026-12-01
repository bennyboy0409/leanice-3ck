import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MathUtils, SRGBColorSpace } from "three";
import { mixes } from "../mixes";
import { applyStagePose, createStageMotion, sampleStage } from "../stage-motion";

gsap.registerPlugin(ScrollTrigger);

const cameraPosition = [0.45, 3.12, 7.5];
const viewHeight = 3.76;
const cameraTarget = [0, 1.48, 0];
const mixIds = mixes.map((mix) => mix.id);
const sceneLights = Object.fromEntries(mixes.map((mix) => [mix.id, mix.sceneLight]));
const alternateLabels = Object.fromEntries(mixIds
  .filter((id) => id !== "lotus")
  .map((id) => [id, `/model/${id}-label.jpg`]));

function SceneCamera() {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    camera.zoom = size.height / viewHeight;
    camera.lookAt(...cameraTarget);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.height, invalidate]);
  return null;
}

function Product({ mix, direction, hero, motion, layer, onReady, onUnavailable }) {
  const { scene } = useGLTF("/model/leanice-studio.glb", false, true);
  const labels = useTexture(alternateLabels);
  const { gl, invalidate } = useThree();
  const pivot = useRef(null);
  const rimLight = useRef(null);
  const shown = useRef(null);
  const stage = useRef(createStageMotion());
  const rotation = useRef({ yaw: 0, scroll: 0 });

  const product = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((part) => {
      if (part.isMesh) {
        part.castShadow = true;
        part.receiveShadow = true;
      }
    });
    const wrap = root.getObjectByName("Wrap");
    wrap.material = wrap.material.clone();
    const lotusLabel = wrap.material.map;
    return {
      root,
      wrap,
      labels: { lotus: lotusLabel, ...labels },
      scoops: Object.fromEntries(mixIds.map((id) => [id, root.getObjectByName(`Mix-${id}`)])),
      toppings: Object.fromEntries(mixIds.map((id) => [id, root.getObjectByName(`Air-${id}`)])),
    };
  }, [scene, labels]);

  useLayoutEffect(() => {
    for (const texture of Object.values(labels)) {
      texture.flipY = false;
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
      texture.needsUpdate = true;
    }
  }, [labels, gl]);

  useLayoutEffect(() => {
    const controls = motion.current;
    controls.invalidate = invalidate;
    const contextLost = () => onUnavailable();
    gl.domElement.addEventListener("webglcontextlost", contextLost);
    return () => {
      controls.invalidate = null;
      gl.domElement.removeEventListener("webglcontextlost", contextLost);
    };
  }, [gl, invalidate, motion, onUnavailable]);

  useEffect(() => {
    const heroElement = hero.current;
    const rotationState = rotation.current;
    if (!heroElement) return;
    const trigger = ScrollTrigger.create({
      trigger: heroElement,
      start: "top top",
      end: "+=480",
      onUpdate: ({ progress }) => {
        rotationState.scroll = progress * 0.27;
        heroElement.style.setProperty("--statue-shift", `${progress * 23}px`);
        invalidate();
      },
    });
    return () => {
      trigger.kill();
      rotationState.scroll = 0;
      heroElement.style.removeProperty("--statue-shift");
    };
  }, [hero, invalidate]);

  useLayoutEffect(() => {
    invalidate();
  }, [mix, direction, invalidate]);

  useFrame((_, delta) => {
    const controls = motion.current;
    const animation = stage.current;
    const request = { id: mix.id, direction };
    const animating = sampleStage(animation, performance.now(), request, true, controls.visible);
    if (!animation.shown) return;

    const model = pivot.current;
    const rotationState = rotation.current;
    const targetYaw = controls.yaw + rotationState.scroll;
    if (shown.current !== animation.shown) {
      const first = shown.current === null;
      shown.current = animation.shown;
      for (const id of mixIds) {
        product.scoops[id].visible = id === shown.current;
        product.toppings[id].visible = id === shown.current;
      }
      product.wrap.material.map = product.labels[shown.current];
      product.wrap.material.needsUpdate = true;
      rimLight.current.color.set(sceneLights[shown.current]);
      rotationState.yaw = targetYaw;
      if (first) requestAnimationFrame(() => onReady(true));
    }

    const step = Math.min(delta, 1 / 26);
    rotationState.yaw = MathUtils.damp(rotationState.yaw, targetYaw, 20, step);
    model.rotation.y = rotationState.yaw + animation.pose.yaw;
    model.rotation.x = MathUtils.damp(model.rotation.x, controls.vertical, 20, step);
    product.toppings[shown.current].position.y = animation.pose.lift;
    applyStagePose(layer.current, animation);

    if (animating || Math.abs(rotationState.yaw - targetYaw) + Math.abs(model.rotation.x - controls.vertical) > 0.001) {
      invalidate();
    }
  });

  return (
    <>
      <hemisphereLight args={["#fff1de", "#796960", 1.05]} />
      <directionalLight
        castShadow
        position={[-3.7, 5.2, 4.4]}
        color="#fff0dd"
        intensity={2.45}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-2.2}
        shadow-camera-right={2.2}
        shadow-camera-top={3.4}
        shadow-camera-bottom={-1.4}
        shadow-camera-near={0.4}
        shadow-camera-far={12}
        shadow-normalBias={0.017}
      />
      <directionalLight position={[2.9, 2, 4.6]} color="#eff0ff" intensity={0.7} />
      <directionalLight ref={rimLight} position={[3.4, 4.1, -2.6]} color="#ffc08c" intensity={1.94} />
      <group ref={pivot}>
        <primitive object={product.root} dispose={null} />
      </group>
    </>
  );
}

export default function ProductScene(props) {
  const layer = useRef(null);

  return (
    <div className="product-webgl" ref={layer} aria-hidden="true">
      <Canvas
        frameloop="demand"
        shadows
        orthographic
        camera={{ position: cameraPosition, near: 0.1, far: 45 }}
        dpr={[1, 1.55]}
        gl={{ alpha: true, antialias: true, powerPreference: "default" }}
        resize={{ scroll: false }}
      >
        <SceneCamera />
        <Suspense fallback={null}>
          <Product {...props} layer={layer} />
        </Suspense>
      </Canvas>
    </div>
  );
}
