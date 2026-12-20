import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { WorldPalette } from "./palette";
import { prefersReducedMotion } from "./useWorldTheme";

/** true mientras la persona arrastra (para no confundir un giro con un toque). */
export const DragContext = createContext<{ current: boolean }>({ current: false });
export const useDragged = () => useContext(DragContext);

interface StageProps {
  palette: WorldPalette;
  /** Ancho del mundo que tiene que entrar en pantalla, en unidades de la escena. */
  fit: number;
  /** Altura del punto al que mira la cámara. */
  target?: number;
  height: number | string;
  rotatable?: boolean;
  /** Giro inicial del mundo, en radianes. */
  initialRotation?: number;
  label: string;
  children: ReactNode;
}

function Frame({ fit, target = 1.5 }: { fit: number; target?: number }) {
  const get = useThree((s) => s.get);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const cam = get().camera as THREE.OrthographicCamera;
    cam.zoom = Math.min(size.width / fit, size.height / (fit * 0.95));
    cam.position.set(10, 10 + target, 10);
    cam.lookAt(0, target, 0);
    cam.updateProjectionMatrix();
  }, [get, size.width, size.height, fit, target]);
  return null;
}

/** Giro del mundo con un poco de inercia. */
class Spin {
  value: number;
  target: number;
  constructor(v: number) {
    this.value = v;
    this.target = v;
  }
  step(delta: number): number {
    this.value += (this.target - this.value) * Math.min(1, delta * 8);
    return this.value;
  }
  aim(v: number) {
    this.target = v;
  }
}

function Spinner({ spin, children }: { spin: Spin; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const v = spin.step(delta);
    if (g.current) g.current.rotation.y = v;
  });
  return <group ref={g}>{children}</group>;
}

/**
 * El escenario 3D común: cámara isométrica, luz de un lado, sombras suaves y
 * giro con el dedo. Mantiene la resolución baja en móviles (máximo 1,5) y se
 * queda quieto si la persona pidió menos movimiento.
 */
export default function Stage({ palette, fit, target, height, rotatable = true, initialRotation = 0, label, children }: StageProps) {
  const dragged = useRef(false);
  const [spin] = useState(() => new Spin(initialRotation));
  const start = useRef<{ x: number; rot: number } | null>(null);
  const reduced = prefersReducedMotion();

  const onDown = (e: React.PointerEvent) => {
    if (!rotatable) return;
    start.current = { x: e.clientX, rot: spin.target };
    dragged.current = false;
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    if (Math.abs(dx) > 6) dragged.current = true;
    spin.aim(start.current.rot + dx * 0.012);
  };
  const onUp = () => {
    start.current = null;
    // El toque que cierra un arrastre no cuenta como clic.
    window.setTimeout(() => (dragged.current = false), 0);
  };

  return (
    <div
      role="img"
      aria-label={label}
      style={{ height, touchAction: rotatable ? "pan-y" : "auto", cursor: rotatable ? "grab" : "default" }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onUp}
    >
      <Canvas
        orthographic
        shadows
        dpr={[1, 1.5]}
        frameloop={reduced ? "demand" : "always"}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        camera={{ position: [10, 11, 10], zoom: 40, near: 0.1, far: 100 }}
      >
        <Frame fit={fit} target={target} />
        <hemisphereLight args={[palette.hemiSky, palette.hemiGround, palette.hemi]} />
        <directionalLight
          position={[-5, 11, 7]}
          intensity={palette.sunIntensity}
          color={palette.sun}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={8}
          shadow-camera-bottom={-6}
          shadow-bias={-0.0006}
        />
        <DragContext.Provider value={dragged}>
          <Spinner spin={spin}>{children}</Spinner>
        </DragContext.Provider>
      </Canvas>
    </div>
  );
}
