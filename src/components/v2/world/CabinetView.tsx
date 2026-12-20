import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PALETTES, type WorldPalette } from "./palette";
import { prefersReducedMotion, useWorldTheme } from "./useWorldTheme";
import { MARQUEE, SCREEN, markSeated, wasSeated, type CabinetHit } from "./cabinetLayout";


/** Distancia de los ojos a la máquina cuando juegas. */
const D = 2;
const EYE_Y = 1.5;
const FOV = 50;


function marqueeTexture(title: string, bg: string, fg: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 160);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const text = title.toUpperCase();
    let size = 84;
    do {
      g.font = `800 ${size}px Unbounded, Figtree, system-ui, sans-serif`;
      size -= 4;
    } while (g.measureText(text).width > 900 && size > 30);
    g.fillText(text, 512, 86);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Tamaño de la vista a la distancia de la máquina cuando estás jugando. */
function useView() {
  const size = useThree((s) => s.size);
  const aspect = size.width / Math.max(1, size.height);
  const vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  return { vw: vh * aspect, vh };
}

function Rig({ near, skip }: { near: boolean; skip: boolean }) {
  const get = useThree((s) => s.get);
  const z = useRef(skip ? D : D + 5.5);
  const reduced = prefersReducedMotion();
  useFrame((st, dt) => {
    const cam = get().camera as THREE.PerspectiveCamera;
    const target = near ? D : D + 5.5;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.6);
    const before = z.current;
    z.current += (target - z.current) * k;
    const walking = Math.abs(target - before) > 0.01 && !reduced;
    cam.position.set(0, EYE_Y + (walking ? Math.sin(st.clock.elapsedTime * 9) * 0.02 : 0), z.current);
    cam.fov = FOV;
    cam.near = 0.05;
    cam.far = 60;
    cam.updateProjectionMatrix();
    cam.lookAt(0, EYE_Y, 0);
  });
  return null;
}

/** La máquina en la que juegas, a medida de la pantalla del móvil. */
function Cabinet({ p, color, title, hit, combo }: { p: WorldPalette; color: string; title: string; hit: CabinetHit | null; combo: number }) {
  const { vw, vh } = useView();
  const group = useRef<THREE.Group>(null);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const flash = useRef(0);
  const shake = useRef(0);
  const okRef = useRef(true);
  const reduced = prefersReducedMotion();
  const tex = useMemo(() => marqueeTexture(title, p.ink, color), [title, p.ink, color]);
  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => {
    if (!hit) return;
    okRef.current = hit.ok;
    if (hit.ok) flash.current = 1;
    else shake.current = 0.45;
  }, [hit]);

  // Medidas: la cara frontal ocupa justo la vista; detrás, el mueble.
  const W = vw * 1.02;
  const top = EYE_Y + vh / 2;
  const bottom = EYE_Y - vh / 2;
  const sTop = top - vh * SCREEN.top;
  const sBottom = bottom + vh * SCREEN.bottom;
  const sW = vw * (1 - SCREEN.side * 2);
  const marqueeH = vh * MARQUEE.height;
  const BULBS = 14;
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const cGold = useMemo(() => new THREE.Color(p.goldLight), [p.goldLight]);
  const cMint = useMemo(() => new THREE.Color(p.mint), [p.mint]);
  const cRose = useMemo(() => new THREE.Color(p.rose), [p.rose]);
  const cDim = useMemo(() => new THREE.Color(p.wallSide), [p.wallSide]);

  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    flash.current = Math.max(0, flash.current - dt * 2.2);
    shake.current = Math.max(0, shake.current - dt);
    if (group.current) {
      group.current.rotation.z = reduced ? 0 : Math.sin(shake.current * 70) * shake.current * 0.03;
    }
    if (screen.current) screen.current.color.set(p.ink).lerp(cMint, flash.current * 0.5);
    const b = bulbs.current;
    if (b) {
      // Las bombillas corren más rápido con el combo; destellan al acertar o fallar.
      const speed = 3 + Math.min(combo, 8) * 1.5;
      for (let i = 0; i < BULBS; i++) {
        tmp.position.set(-sW / 2 + (sW * (i + 0.5)) / BULBS, top - vh * MARQUEE.bulbs, 0.09);
        tmp.scale.setScalar(1);
        tmp.updateMatrix();
        b.setMatrixAt(i, tmp.matrix);
        const on = reduced ? true : Math.sin(t * speed - i * 0.9) > 0.2;
        if (shake.current > 0) col.copy(cRose);
        else if (flash.current > 0.1) col.copy(cMint);
        else col.copy(on ? cGold : cDim);
        b.setColorAt(i, col);
      }
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group ref={group}>
      {/* Cuerpo del mueble, hacia atrás */}
      <mesh position={[0, EYE_Y, -0.75]}>
        <boxGeometry args={[W, vh * 1.05, 1.4]} />
        <meshLambertMaterial color={color} />
      </mesh>
      {/* Cara frontal (marco) */}
      <mesh position={[0, EYE_Y, 0]}>
        <planeGeometry args={[W, vh * 1.05]} />
        <meshLambertMaterial color={p.ink} />
      </mesh>
      {/* Marquesina con el nombre del juego */}
      <mesh position={[0, top - vh * MARQUEE.center, 0.06]}>
        <boxGeometry args={[sW, marqueeH, 0.1]} />
        <meshBasicMaterial attach="material-4" map={tex} />
        <meshBasicMaterial attach="material-0" color={color} />
        <meshBasicMaterial attach="material-1" color={color} />
        <meshBasicMaterial attach="material-2" color={color} />
        <meshBasicMaterial attach="material-3" color={color} />
        <meshBasicMaterial attach="material-5" color={color} />
      </mesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, BULBS]}>
        <sphereGeometry args={[vh * 0.009, 8, 8]} />
        <meshBasicMaterial />
      </instancedMesh>
      {/* Pantalla: la interfaz del juego va encima */}
      <mesh position={[0, (sTop + sBottom) / 2, 0.02]}>
        <planeGeometry args={[sW, sTop - sBottom]} />
        <meshBasicMaterial ref={screen} color={p.ink} />
      </mesh>
      {/* Panel de mandos inclinado */}
      <group position={[0, sBottom - vh * SCREEN.bottom * 0.55, 0.25]} rotation={[-0.7, 0, 0]}>
        <mesh>
          <boxGeometry args={[W * 0.98, vh * SCREEN.bottom * 0.9, 0.5]} />
          <meshLambertMaterial color={color} />
        </mesh>
        <mesh position={[-W * 0.28, 0, 0.25 + vh * 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[vh * 0.006, vh * 0.006, vh * 0.06, 10]} />
          <meshLambertMaterial color={p.ink} />
        </mesh>
        <mesh position={[-W * 0.28, 0, 0.25 + vh * 0.065]}>
          <sphereGeometry args={[vh * 0.02, 14, 14]} />
          <meshLambertMaterial color={p.rose} />
        </mesh>
        {[p.mint, p.gold, p.cobaltLight].map((c, i) => (
          <mesh key={i} position={[W * (0.08 + i * 0.12), 0, 0.26]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[vh * 0.018, vh * 0.018, vh * 0.012, 16]} />
            <meshLambertMaterial color={c} emissive={c} emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** El salón: suelo, paredes con neón y otras máquinas a los lados. */
function Hall({ p, colors }: { p: WorldPalette; colors: string[] }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]}>
        <planeGeometry args={[14, 20]} />
        <meshLambertMaterial color={p.floor} />
      </mesh>
      <mesh position={[0, 2.5, -1.6]}>
        <planeGeometry args={[14, 5]} />
        <meshLambertMaterial color={p.wall} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 6.5, 1.4, 0]}>
          <boxGeometry args={[0.04, 0.06, 18]} />
          <meshBasicMaterial color={s < 0 ? p.rose : p.cobaltLight} />
        </mesh>
      ))}
      {colors.map((c, i) => {
        const x = (i < 2 ? -1 : 1) * (1.35 + (i % 2) * 1.3);
        return (
          <group key={i} position={[x, 0, -0.6]}>
            <mesh position={[0, 1.0, 0]}>
              <boxGeometry args={[1.1, 2.0, 0.9]} />
              <meshLambertMaterial color={c} />
            </mesh>
            <mesh position={[0, 1.3, 0.46]}>
              <planeGeometry args={[0.8, 0.55]} />
              <meshBasicMaterial color={p.ink} />
            </mesh>
            <mesh position={[0, 1.85, 0.46]}>
              <planeGeometry args={[0.9, 0.2]} />
              <meshBasicMaterial color={p.goldLight} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/**
 * Primera persona delante de la máquina: llegas caminando y el juego aparece en
 * su pantalla. La máquina responde a la partida (luces, destello, temblor).
 */
export default function CabinetView({ color, title, hit, combo, label }: { color: "cobalt" | "gold" | "cobaltLight" | "mint" | "rose"; title: string; hit: CabinetHit | null; combo: number; label: string }) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  const reduced = prefersReducedMotion();
  const [skip] = useState(() => wasSeated());
  const [near, setNear] = useState(reduced || skip);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    markSeated();
    const id = window.setTimeout(() => setNear(true), 150);
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => {
      markSeated();
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", on);
    };
  }, []);
  const others = [p.gold, p.mint, p.rose, p.cobaltLight];

  return (
    <div role="img" aria-label={label} className="absolute inset-0">
      <Canvas dpr={[1, 1.5]} frameloop={hidden ? "never" : "always"} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} camera={{ position: [0, EYE_Y, D + 5.5], fov: FOV }}>
        <Rig near={near} skip={skip} />
        <hemisphereLight args={[p.hemiSky, p.hemiGround, p.hemi + 0.2]} />
        <directionalLight position={[3, 6, 6]} intensity={p.sunIntensity * 0.7} color={p.sun} />
        <Hall p={p} colors={others} />
        <Cabinet p={p} color={p[color]} title={title} hit={hit} combo={combo} />
      </Canvas>
    </div>
  );
}
