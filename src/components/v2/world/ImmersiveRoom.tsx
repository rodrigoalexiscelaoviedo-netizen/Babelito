import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DragContext } from "./Stage";
import Maica3D from "./Maica3D";
import Burst from "./Burst";
import Npc, { type NpcReaction } from "./Npc";
import { npcLook } from "./npcLooks";
import { furnitureAt } from "./roomKits";
import RoomSet from "./RoomSet";
import { ROOM_SPECS, SEATS } from "./roomSpecs";
import { PALETTES, type WorldPalette } from "./palette";
import { prefersReducedMotion, useWorldTheme } from "./useWorldTheme";
import { PROPS } from "./props";
import { FALLBACK, KITS, Pin, Ring, STATIONS, Shell, Station, type PinState } from "./RoomScene";
import type { StepKey } from "../../../lib/situations";
import type { RoomFind } from "../../../lib/roomObjects";

type V3 = [number, number, number];
export type RoomMode = "overview" | "explore" | StepKey;

/** «Mirar alrededor»: de pie en la alfombra, giras 360°. */
const EXPLORE = { eye: [0.4, 1.3, 2.4] as V3, look: [0.3, 0.8, -1.0] as V3 };
/** Giro máximo al mirar: de la puerta (izquierda) a la ventana (derecha); detrás solo hay pared. */
const EXPLORE_YAW = 1.9;

/** Dónde te paras en cada puesto (ojos) y a qué miras. */
const POSES: Record<StepKey, { eye: V3; look: V3 }> = {
  phrases: { eye: [-0.15, 1.2, -0.3], look: [-0.15, 1.3, -2.9] },
  quiz: { eye: [-0.15, 1.18, -1.7], look: [-2.45, 1.0, -1.7] },
  dialogue: { eye: [0.55, 1.18, -0.35], look: [2.3, 1.0, 1.2] },
  roleplay: { eye: [-0.2, 1.18, 1.35], look: [-2.3, 1.05, 1.35] },
};
const NPC_AT: Record<"quiz" | "dialogue" | "roleplay", V3> = {
  quiz: [-2.45, 0, -1.7],
  dialogue: [2.3, 0, 1.2],
  roleplay: [-2.3, 0, 1.35],
};

/**
 * Paleta apagada: la sala empieza casi gris y recupera el color con cada paso
 * hecho (como en Noun Town, donde cada palabra le devuelve color al pueblo).
 */
function tint(p: WorldPalette, amount: number): WorldPalette {
  const out = { ...p } as Record<string, string | number>;
  const hsl = { h: 0, s: 0, l: 0 };
  for (const [k, v] of Object.entries(p)) {
    if (typeof v !== "string" || !v.startsWith("#") || k.startsWith("sky") || k.startsWith("hemi")) continue;
    const c = new THREE.Color(v);
    c.getHSL(hsl);
    c.setHSL(hsl.h, hsl.s * amount, hsl.l);
    out[k] = `#${c.getHexString()}`;
  }
  return out as unknown as WorldPalette;
}

/** Lo mismo para un color suelto (los que son propios de un decorado). */
function toneHex(hex: string, amount: number): string {
  const hsl = { h: 0, s: 0, l: 0 };
  const c = new THREE.Color(hex);
  c.getHSL(hsl);
  return `#${c.setHSL(hsl.h, hsl.s * amount, hsl.l).getHexString()}`;
}

/** Cámara: vista general en diagonal o tus ojos en un puesto; vuela de una a otra. */
function Rig({ mode, yaw }: { mode: RoomMode; yaw: React.MutableRefObject<number> }) {
  const get = useThree((s) => s.get);
  const eye = useRef(new THREE.Vector3(14, 12, 14));
  const look = useRef(new THREE.Vector3(0, 0.6, 0));
  const fov = useRef(30);
  const reduced = prefersReducedMotion();

  useFrame((_, dt) => {
    const st = get();
    const cam = st.camera as THREE.PerspectiveCamera;
    const aspect = st.size.width / Math.max(1, st.size.height);
    let tEye: THREE.Vector3;
    let tLook: THREE.Vector3;
    let tFov: number;
    if (mode === "overview") {
      tFov = 30;
      const half = Math.min(Math.tan(THREE.MathUtils.degToRad(tFov / 2)), Math.tan(THREE.MathUtils.degToRad(tFov / 2)) * aspect);
      const portrait = aspect < 0.8;
      const dist = (portrait ? 5.0 : 4.6) / half;
      const az = Math.PI / 4 + yaw.current;
      const el = THREE.MathUtils.degToRad(34);
      // En vertical, la sala sube para dejar sitio al panel de abajo.
      tLook = new THREE.Vector3(0, portrait ? -1.3 : 0.1, 0);
      tEye = new THREE.Vector3(Math.cos(el) * Math.sin(az) * dist, Math.sin(el) * dist + 0.5, Math.cos(el) * Math.cos(az) * dist);
    } else {
      const pose = mode === "explore" ? EXPLORE : POSES[mode];
      tFov = aspect < 0.8 ? 70 : 52;
      tEye = new THREE.Vector3(...pose.eye);
      const dir = new THREE.Vector3(...pose.look).sub(tEye);
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.clamp(yaw.current, mode === "explore" ? -EXPLORE_YAW : -0.75, mode === "explore" ? EXPLORE_YAW : 0.75));
      tLook = tEye.clone().add(dir);
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    eye.current.lerp(tEye, k);
    look.current.lerp(tLook, k);
    fov.current += (tFov - fov.current) * k;
    cam.position.copy(eye.current);
    cam.fov = fov.current;
    cam.near = 0.05;
    cam.far = 120;
    cam.updateProjectionMatrix();
    cam.lookAt(look.current);
  });
  return null;
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function cardTexture(top: string, main: string, bg: string, fg: string) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 512;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(8, 8, 752, 496, 48);
    g.fill();
    g.fillStyle = fg;
    g.globalAlpha = 0.75;
    g.font = "600 34px Figtree, system-ui, sans-serif";
    wrap(g, top, 660).slice(0, 2).forEach((l, i) => g.fillText(l, 54, 84 + i * 42));
    g.globalAlpha = 1;
    let size = 64;
    let lines: string[] = [];
    do {
      g.font = `800 ${size}px Unbounded, Figtree, system-ui, sans-serif`;
      lines = wrap(g, main, 660);
      size -= 4;
    } while (lines.length * size * 1.2 > 300 && size > 30);
    const lh = (size + 4) * 1.2;
    const y0 = 290 - ((lines.length - 1) * lh) / 2;
    lines.forEach((l, i) => g.fillText(l, 54, y0 + i * lh));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export interface Card3DData {
  front: string;
  frontTop: string;
  back: string;
  backTop: string;
  id: number;
}

/**
 * La tarjeta de la frase como objeto de la escena: flota delante de ti, frente
 * a la pizarra, y gira de verdad al darle vuelta.
 */
function Card3D({ p, card, flipped, onTap }: { p: WorldPalette; card: Card3DData; flipped: boolean; onTap: () => void }) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef(0);
  const enter = useRef(0);
  const front = useMemo(() => cardTexture(card.frontTop, card.front, "#ffffff", "#1a1a2e"), [card.frontTop, card.front]);
  const back = useMemo(() => cardTexture(card.backTop, card.back, p.cobalt, "#ffffff"), [card.backTop, card.back, p.cobalt]);
  useEffect(
    () => () => {
      front.dispose();
      back.dispose();
    },
    [front, back]
  );
  useEffect(() => {
    enter.current = 0;
    spin.current = 0;
  }, [card.id]);

  useFrame((st, dt) => {
    const g = group.current;
    if (!g) return;
    const cam = st.camera as THREE.PerspectiveCamera;
    const aspect = st.size.width / Math.max(1, st.size.height);
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const w = 0.9;
    // Distancia para que ocupe ~82 % del ancho de la vista, sin pasar de 1,3.
    const d = Math.min(1.3, w / (0.82 * vh * aspect));
    const fwd = new THREE.Vector3();
    cam.getWorldDirection(fwd);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    enter.current = Math.min(1, enter.current + dt * 3);
    const e = 1 - Math.pow(1 - enter.current, 3);
    g.position.copy(cam.position).addScaledVector(fwd, d).addScaledVector(up, vh * d * 0.16 - (1 - e) * 0.4);
    g.quaternion.copy(cam.quaternion);
    spin.current += ((flipped ? Math.PI : 0) - spin.current) * Math.min(1, dt * 9);
    g.rotateY(spin.current);
    g.rotateX(Math.sin(st.clock.elapsedTime * 1.5) * 0.02);
  });

  return (
    <group
      ref={group}
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
    >
      <mesh>
        <planeGeometry args={[0.9, 0.6]} />
        <meshBasicMaterial map={front} transparent side={THREE.FrontSide} />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.9, 0.6]} />
        <meshBasicMaterial map={back} transparent side={THREE.FrontSide} />
      </mesh>
    </group>
  );
}

function labelTexture(word: string, sub: string, bg: string, fg: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 200;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(6, 6, 500, 150, 40);
    g.fill();
    // Piquito hacia el objeto
    g.beginPath();
    g.moveTo(230, 154);
    g.lineTo(256, 194);
    g.lineTo(282, 154);
    g.fill();
    g.fillStyle = fg;
    g.textAlign = "center";
    let size = 76;
    do {
      g.font = `800 ${size}px Unbounded, Figtree, system-ui, sans-serif`;
      size -= 4;
    } while (g.measureText(word).width > 450 && size > 28);
    g.fillText(word, 256, sub ? 92 : 108);
    if (sub) {
      g.globalAlpha = 0.7;
      g.font = "600 36px Figtree, system-ui, sans-serif";
      g.fillText(sub, 256, 138);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Etiqueta flotante con el nombre del objeto; entra con un saltito. */
function FindLabel({ at, word, sub, bg, fg }: { at: V3; word: string; sub: string; bg: string; fg: string }) {
  const tex = useMemo(() => labelTexture(word, sub, bg, fg), [word, sub, bg, fg]);
  useEffect(() => () => tex.dispose(), [tex]);
  const ref = useRef<THREE.Sprite>(null);
  const mat = useRef<THREE.SpriteMaterial>(null);
  const t0 = useRef(0);
  const ndc = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, dt) => {
    const sp = ref.current;
    if (!sp) return;
    // Solo se leen bien las etiquetas hacia el centro de la vista: las del borde (o detrás) se apagan, así no se pisan ni se cortan.
    ndc.set(...at).project(st.camera);
    const edge = ndc.z > 1 ? 1 : Math.abs(ndc.x);
    if (mat.current) mat.current.opacity = 1 - THREE.MathUtils.smoothstep(edge, 0.5, 0.78);
    t0.current = Math.min(1, t0.current + dt * 4);
    const e = 1 - Math.pow(1 - t0.current, 3);
    const k = 0.2 + e * 0.8 + Math.sin(t0.current * Math.PI) * 0.15;
    // Tamaño casi constante en pantalla: lejos crece, cerca no tapa la vista.
    const h = THREE.MathUtils.clamp(st.camera.position.distanceTo(sp.position) * 0.12, 0.16, 0.55) * k;
    sp.scale.set(h * 2.56, h, 1);
    sp.position.set(at[0], at[1] + Math.sin(st.clock.elapsedTime * 1.6) * 0.03, at[2]);
  });
  return (
    <sprite ref={ref} position={at} renderOrder={10}>
      <spriteMaterial ref={mat} map={tex} transparent depthTest={false} />
    </sprite>
  );
}

/** Destello sobre lo que aún no has descubierto. */
function Sparkle({ at, color }: { at: V3; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((st) => {
    const m = ref.current;
    if (!m) return;
    const t = st.clock.elapsedTime;
    m.rotation.y = t * 1.8;
    m.position.y = at[1] - 0.25 + Math.sin(t * 2.4 + at[0]) * 0.06;
    const s = 1 + Math.sin(t * 4 + at[2]) * 0.18;
    m.scale.setScalar(s);
  });
  return (
    <mesh ref={ref} position={[at[0], at[1] - 0.25, at[2]]}>
      <octahedronGeometry args={[0.09, 0]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

/** Zona invisible que se toca para nombrar un objeto. */
function FindZone({ f, onFind }: { f: RoomFind; onFind: (key: string) => void }) {
  const dragged = useContext(DragContext);
  return (
    <mesh
      position={f.at}
      onClick={(e) => {
        e.stopPropagation();
        if (!dragged?.current) onFind(f.key);
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <boxGeometry args={f.size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

export interface ExploreView {
  finds: RoomFind[];
  /** Objetos con la etiqueta visible: clave → [palabra, ayuda]. */
  labels: Record<string, [string, string]>;
  /** Objetos con destello (aún por descubrir). */
  sparkles: string[];
  /** Objetos cuya palabra está pendiente de repaso (destello rosa). */
  dueKeys?: string[];
  onFind: (key: string) => void;
}

interface Props {
  explore?: ExploreView | null;
  situationId: string;
  mode: RoomMode;
  states: Record<StepKey, PinState>;
  /** Pasos hechos (0-4): cuánto color tiene la sala. */
  progress: number;
  onSelect: (k: StepKey) => void;
  speaking?: "npc" | null;
  reaction?: NpcReaction;
  card?: Card3DData | null;
  cardFlipped?: boolean;
  onCardTap?: () => void;
  cheer?: number;
  label: string;
}

/**
 * La sala a pantalla completa. En la vista general la ves entera y tocas un
 * puesto; la cámara entra y quedas en primera persona frente al personaje o
 * la pizarra. Arrastrar gira la sala (o la mirada, dentro de un puesto).
 */
export default function ImmersiveRoom({ explore = null, situationId, mode, states, progress, onSelect, speaking = null, reaction, card, cardFlipped = false, onCardTap, cheer = 0, label }: Props) {
  const theme = useWorldTheme();
  const base = PALETTES[theme];
  const color = 0.18 + (Math.min(4, progress) / 4) * 0.82;
  const p = useMemo(() => tint(base, color), [base, color]);
  const kit = KITS[situationId] ?? FALLBACK;
  const set = situationId in ROOM_SPECS;
  const seats = SEATS[situationId];
  const tone = useCallback((hex: string) => toneHex(hex, color), [color]);
  const accent = p[kit.accent];
  const Quiz = PROPS[kit.quiz];
  const Dialogue = PROPS[kit.dialogue];
  const quizAt = furnitureAt(kit, "quiz");
  const talkAt = furnitureAt(kit, "dialogue");
  const yaw = useRef(0);
  const dragged = useRef(false);
  const start = useRef<{ x: number; yaw: number } | null>(null);
  const [burst, setBurst] = useState(false);
  const [hop, setHop] = useState(0);
  const reduced = prefersReducedMotion();
  // PWA/móvil: con la app en segundo plano no se dibuja nada (batería).
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  const fp = mode !== "overview";
  const exploring = mode === "explore";
  const pick = exploring ? () => undefined : onSelect;

  useEffect(() => {
    yaw.current = 0;
  }, [mode]);

  useEffect(() => {
    if (!cheer) return;
    const id = window.setTimeout(() => {
      setBurst(true);
      setHop((h) => h + 1);
    }, 500);
    return () => window.clearTimeout(id);
  }, [cheer]);

  const eyeOf = (k: StepKey) => POSES[k].eye;
  const order: StepKey[] = ["phrases", "dialogue", "quiz", "roleplay"];
  const npcTalk = (k: StepKey) => mode === k && speaking === "npc";
  const npcReact = (k: StepKey) => (mode === k ? reaction : undefined);

  return (
    <div
      role="img"
      aria-label={label}
      className="absolute inset-0"
      style={{ touchAction: "none" }}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, yaw: yaw.current };
        dragged.current = false;
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const dx = e.clientX - start.current.x;
        if (Math.abs(dx) > 6) dragged.current = true;
        const y = start.current.yaw - dx * (fp && !exploring ? 0.004 : 0.008);
        yaw.current = exploring ? THREE.MathUtils.clamp(y, -EXPLORE_YAW, EXPLORE_YAW) : fp ? THREE.MathUtils.clamp(y, -0.75, 0.75) : y;
      }}
      onPointerUp={() => {
        start.current = null;
        window.setTimeout(() => (dragged.current = false), 0);
      }}
      onPointerCancel={() => (start.current = null)}
      onPointerLeave={() => (start.current = null)}
    >
      <Canvas shadows dpr={[1, 1.5]} frameloop={hidden ? "never" : reduced ? "demand" : "always"} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} camera={{ position: [14, 12, 14], fov: 30 }}>
        <Rig mode={mode} yaw={yaw} />
        <hemisphereLight args={[p.hemiSky, p.hemiGround, p.hemi]} />
        <directionalLight
          position={[-5, 11, 7]}
          intensity={p.sunIntensity}
          color={p.sun}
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
          <Shell p={p} accent={accent} />
          {/* En primera persona se cierra la sala: las dos paredes que faltan */}
          {fp && !set && (
            <group>
              <mesh position={[3.06, 1.1, 0]}>
                <boxGeometry args={[0.12, 2.2, 6.24]} />
                <meshLambertMaterial color={p.wallSide} />
              </mesh>
              <mesh position={[0, 1.1, 3.06]}>
                <boxGeometry args={[6.24, 2.2, 0.12]} />
                <meshLambertMaterial color={p.wall} />
              </mesh>
              <mesh position={[3.0, 1.35, -0.8]}>
                <boxGeometry args={[0.04, 0.85, 1.2]} />
                <meshLambertMaterial color={p.window} emissive={p.windowEmissive} emissiveIntensity={p.windowGlow} />
              </mesh>
            </group>
          )}

          {set ? (
            <RoomSet id={situationId} p={p} tone={tone} night={theme === "night"} fp={fp} exploring={exploring} pick={pick} />
          ) : (
            <Station k="phrases" onSelect={pick}>
              <PROPS.Board p={p} position={STATIONS.phrases.at} accent={accent} />
            </Station>
          )}
          <Station k="quiz" onSelect={pick}>
            {!set && <Quiz p={p} position={quizAt.at} rotationY={quizAt.r} accent={accent} />}
            <Npc p={p} seated={seats?.desk} look={npcLook(situationId, "quiz")} position={NPC_AT.quiz} faceTo={eyeOf("quiz")} accent={p.mint} talking={npcTalk("quiz")} reaction={npcReact("quiz")} />
          </Station>
          <Station k="dialogue" onSelect={pick}>
            {!set && <Dialogue p={p} position={talkAt.at} rotationY={talkAt.r} accent={accent} />}
            <Npc p={p} seated={seats?.talk} look={npcLook(situationId, "dialogue")} position={NPC_AT.dialogue} faceTo={eyeOf("dialogue")} accent={p.rose} talking={npcTalk("dialogue")} reaction={npcReact("dialogue")} />
          </Station>
          {!exploring && (
          <Station k="roleplay" onSelect={onSelect}>
            <Npc p={p} boss look={npcLook(situationId, "roleplay")} position={NPC_AT.roleplay} faceTo={eyeOf("roleplay")} accent={p.cobalt} talking={npcTalk("roleplay")} reaction={npcReact("roleplay")} />
          </Station>
          )}
          {!set && kit.decor.map((d, i) => {
            const C = PROPS[d.k];
            return <C key={i} p={p} position={d.at} rotationY={d.r ?? 0} accent={accent} />;
          })}

          {!fp && (
            <>
              {order.map((k, i) => (
                <Pin key={k} p={p} k={k} index={i} state={states[k]} selected={false} onSelect={onSelect} />
              ))}
              <Ring p={p} at={STATIONS[order.find((k) => states[k] === "next") ?? "phrases"].ring} />
            </>
          )}

          {exploring && explore && (
            <group>
              {explore.finds.map((f) => (
                <FindZone key={f.key} f={f} onFind={explore.onFind} />
              ))}
              {explore.finds.map((f) =>
                explore.labels[f.key] ? (
                  <FindLabel key={`l${f.key}`} at={f.label} word={explore.labels[f.key][0]} sub={explore.labels[f.key][1]} bg={base.paper} fg={base.ink} />
                ) : explore.sparkles.includes(f.key) ? (
                  <Sparkle key={`s${f.key}`} at={f.label} color={explore.dueKeys?.includes(f.key) ? base.rose : base.gold} />
                ) : null
              )}
            </group>
          )}

          {mode === "phrases" && card && onCardTap && <Card3D p={base} card={card} flipped={cardFlipped} onTap={onCardTap} />}

          <Maica3D position={exploring ? [-1.1, 0, 0.6] : fp ? [0.9, 0, 2.3] : [0.4, 0, 2.2]} rotationY={exploring ? 0.69 : -0.5} scale={exploring ? 0.9 : 1.2} hopSignal={hop} mood={progress >= 4 ? "celebrating" : "happy"} />
          {burst && <Burst at={[0.4, 1.2, 2.2]} colors={[base.gold, base.mint, base.cobaltLight, base.rose]} onDone={() => setBurst(false)} />}
        </DragContext.Provider>
      </Canvas>
    </div>
  );
}
