import { useMemo } from "react";
import * as THREE from "three";
import type { WorldPalette } from "./palette";

/**
 * Muebles y objetos de las habitaciones, hechos con formas simples y luz plana
 * (estilo maqueta). Cada uno mide más o menos 1 unidad de base.
 */

type V3 = [number, number, number];
interface P {
  p: WorldPalette;
  position?: V3;
  rotationY?: number;
  accent?: string;
}

function Box({ size, pos, color, cast = true }: { size: V3; pos: V3; color: string; cast?: boolean }) {
  return (
    <mesh position={pos} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} flatShading />
    </mesh>
  );
}

export function Counter({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.7, 0.78, 0.6]} pos={[0, 0.39, 0]} color={accent ?? p.gold} />
      <Box size={[1.85, 0.08, 0.72]} pos={[0, 0.82, 0]} color={p.paper} />
      <Box size={[0.7, 0.22, 0.03]} pos={[0, 0.5, 0.31]} color={p.ink} cast={false} />
      <Box size={[0.36, 0.26, 0.26]} pos={[-0.45, 0.99, -0.05]} color={p.cobalt} />
      <Box size={[0.32, 0.03, 0.22]} pos={[0.45, 0.88, 0.05]} color={p.cobaltLight} />
    </group>
  );
}

export function Board({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  const rows = [p.gold, p.paper, accent ?? p.mint];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.9, 1.0, 0.08]} pos={[0, 0, 0]} color={p.ink} cast={false} />
      {rows.map((c, i) => (
        <group key={i} position={[0, 0.25 - i * 0.25, 0.05]}>
          <Box size={[0.3, 0.09, 0.02]} pos={[-0.65, 0, 0]} color={p.gold} cast={false} />
          <Box size={[0.4, 0.09, 0.02]} pos={[-0.1, 0, 0]} color={p.paper} cast={false} />
          <Box size={[0.45, 0.09, 0.02]} pos={[0.5, 0, 0]} color={c} cast={false} />
        </group>
      ))}
    </group>
  );
}

export function Table({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.2, 0.08, 0.9]} pos={[0, 0.72, 0]} color={p.paper} />
      <Box size={[0.1, 0.7, 0.1]} pos={[0, 0.35, 0]} color={p.ink} />
      <Box size={[0.6, 0.04, 0.5]} pos={[0, 0.02, 0]} color={p.ink} />
      {[-0.85, 0.85].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box size={[0.42, 0.42, 0.42]} pos={[0, 0.21, 0]} color={accent ?? p.rose} />
          <Box size={[0.08, 0.5, 0.42]} pos={[x > 0 ? 0.19 : -0.19, 0.62, 0]} color={accent ?? p.rose} />
        </group>
      ))}
      <mesh position={[-0.2, 0.8, 0.1]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.03, 16]} />
        <meshLambertMaterial color={p.paper} />
      </mesh>
      <mesh position={[0.25, 0.85, -0.1]} castShadow>
        <cylinderGeometry args={[0.06, 0.05, 0.14, 8]} />
        <meshLambertMaterial color={p.gold} />
      </mesh>
    </group>
  );
}

export function Shelf({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  const colors = [p.rose, p.gold, p.mint, accent ?? p.cobaltLight, p.gold, p.rose];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.4, 1.6, 0.45]} pos={[0, 0.8, 0]} color={p.paper} />
      {[0.45, 0.95, 1.42].map((y, r) => (
        <group key={y}>
          <Box size={[1.3, 0.04, 0.44]} pos={[0, y - 0.22, 0.02]} color={p.floorAlt} cast={false} />
          {[0, 1, 2].map((k) => (
            <Box key={k} size={[0.28, 0.3 - (k % 2) * 0.08, 0.3]} pos={[-0.4 + k * 0.4, y - 0.05 - (k % 2) * 0.04, 0.08]} color={colors[(r * 3 + k) % colors.length]} />
          ))}
        </group>
      ))}
    </group>
  );
}

export function Sofa({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  const c = accent ?? p.cobalt;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.7, 0.4, 0.75]} pos={[0, 0.2, 0]} color={c} />
      <Box size={[1.7, 0.5, 0.2]} pos={[0, 0.6, -0.28]} color={c} />
      <Box size={[0.2, 0.32, 0.75]} pos={[-0.85, 0.5, 0]} color={c} />
      <Box size={[0.2, 0.32, 0.75]} pos={[0.85, 0.5, 0]} color={c} />
      <Box size={[0.38, 0.3, 0.12]} pos={[-0.45, 0.55, -0.12]} color={p.gold} />
    </group>
  );
}

export function Bed({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.2, 0.36, 1.9]} pos={[0, 0.18, 0]} color={p.paper} />
      <Box size={[1.24, 0.12, 1.3]} pos={[0, 0.42, 0.3]} color={accent ?? p.cobalt} />
      <Box size={[0.8, 0.14, 0.34]} pos={[0, 0.45, -0.68]} color={p.floorAlt} />
      <Box size={[1.2, 0.7, 0.1]} pos={[0, 0.35, -0.95]} color={p.gold} />
    </group>
  );
}

export function Machine({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[0.8, 1.6, 0.55]} pos={[0, 0.8, 0]} color={accent ?? p.cobalt} />
      <Box size={[0.56, 0.4, 0.03]} pos={[0, 1.15, 0.28]} color={p.ink} cast={false} />
      <Box size={[0.4, 0.08, 0.03]} pos={[0, 1.2, 0.3]} color={p.mint} cast={false} />
      <Box size={[0.5, 0.24, 0.03]} pos={[0, 0.7, 0.28]} color={p.paper} cast={false} />
      <Box size={[0.5, 0.06, 0.06]} pos={[0, 0.4, 0.3]} color={p.gold} cast={false} />
    </group>
  );
}

export function Treadmill({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[0.7, 0.14, 1.5]} pos={[0, 0.07, 0]} color={p.ink} />
      <Box size={[0.6, 0.02, 1.3]} pos={[0, 0.15, 0.05]} color={p.floorAlt} cast={false} />
      <Box size={[0.06, 1.0, 0.06]} pos={[-0.3, 0.6, -0.65]} color={p.ink} />
      <Box size={[0.06, 1.0, 0.06]} pos={[0.3, 0.6, -0.65]} color={p.ink} />
      <Box size={[0.7, 0.24, 0.16]} pos={[0, 1.1, -0.65]} color={accent ?? p.mint} />
    </group>
  );
}

export function Desk({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.5, 0.07, 0.75]} pos={[0, 0.74, 0]} color={p.paper} />
      <Box size={[0.07, 0.72, 0.7]} pos={[-0.7, 0.36, 0]} color={p.ink} />
      <Box size={[0.07, 0.72, 0.7]} pos={[0.7, 0.36, 0]} color={p.ink} />
      {/* Monitor a un lado: en el centro tapaba a quien está detrás del escritorio */}
      <group position={[-0.47, 0, -0.08]} rotation={[0, 0.45, 0]}>
        <Box size={[0.42, 0.28, 0.03]} pos={[0, 1.0, 0]} color={p.ink} />
        <Box size={[0.38, 0.24, 0.02]} pos={[0, 1.0, 0.02]} color={accent ?? p.cobaltLight} cast={false} />
        <Box size={[0.05, 0.12, 0.05]} pos={[0, 0.82, 0]} color={p.ink} />
        <Box size={[0.2, 0.02, 0.14]} pos={[0, 0.785, 0]} color={p.ink} />
      </group>
      <Box size={[0.3, 0.015, 0.22]} pos={[0.12, 0.785, 0.12]} color={p.floorAlt} />
      <Box size={[0.26, 0.015, 0.2]} pos={[0.16, 0.8, 0.1]} color={p.paper} />
      <Box size={[0.5, 0.5, 0.5]} pos={[0, 0.25, 0.65]} color={p.cobalt} />
    </group>
  );
}

export function Plant({ p, position = [0, 0, 0] }: P) {
  return (
    <group position={position}>
      <Box size={[0.4, 0.4, 0.4]} pos={[0, 0.2, 0]} color={p.paper} />
      <mesh position={[0, 0.7, 0]} castShadow>
        <icosahedronGeometry args={[0.34, 0]} />
        <meshLambertMaterial color={p.grass} flatShading />
      </mesh>
      <mesh position={[0.12, 1.0, 0.08]} castShadow>
        <icosahedronGeometry args={[0.22, 0]} />
        <meshLambertMaterial color={p.grass} flatShading />
      </mesh>
    </group>
  );
}

export function Suitcase({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[0.5, 0.62, 0.26]} pos={[0, 0.33, 0]} color={accent ?? p.rose} />
      <Box size={[0.24, 0.12, 0.05]} pos={[0, 0.7, 0]} color={p.ink} />
    </group>
  );
}

export function Boxes({ p, position = [0, 0, 0], rotationY = 0 }: P) {
  const c = "#c99a52";
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[0.6, 0.5, 0.6]} pos={[0, 0.25, 0]} color={c} />
      <Box size={[0.5, 0.42, 0.5]} pos={[0.08, 0.71, -0.04]} color="#d9ad66" />
      <Box size={[0.5, 0.44, 0.5]} pos={[0.65, 0.22, 0.1]} color="#d9ad66" />
      <Box size={[0.62, 0.02, 0.1]} pos={[0, 0.51, 0]} color={p.gold} cast={false} />
    </group>
  );
}

export function Dumbbells({ p, position = [0, 0, 0] }: P) {
  return (
    <group position={position}>
      <Box size={[1.0, 0.1, 0.4]} pos={[0, 0.3, 0]} color={p.ink} />
      {[-0.3, 0, 0.3].map((x) => (
        <group key={x} position={[x, 0.42, 0]}>
          <Box size={[0.06, 0.06, 0.3]} pos={[0, 0, 0]} color={p.paper} />
          <Box size={[0.14, 0.14, 0.08]} pos={[0, 0, -0.15]} color={p.rose} />
          <Box size={[0.14, 0.14, 0.08]} pos={[0, 0, 0.15]} color={p.rose} />
        </group>
      ))}
      <Box size={[0.08, 0.3, 0.08]} pos={[-0.45, 0.15, 0]} color={p.ink} />
      <Box size={[0.08, 0.3, 0.08]} pos={[0.45, 0.15, 0]} color={p.ink} />
    </group>
  );
}

export function QueuePosts({ p, position = [0, 0, 0], rotationY = 0 }: P) {
  const rope = useMemo(() => {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.7, 0.72, 0), new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0.7, 0.72, 0));
    return new THREE.TubeGeometry(c, 12, 0.03, 5, false);
  }, []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-0.7, 0.7].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box size={[0.08, 0.76, 0.08]} pos={[0, 0.38, 0]} color={p.ink} />
          <Box size={[0.24, 0.04, 0.24]} pos={[0, 0.02, 0]} color={p.ink} />
        </group>
      ))}
      <mesh geometry={rope}>
        <meshLambertMaterial color={p.rose} />
      </mesh>
    </group>
  );
}

export function Sign({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[0.07, 1.6, 0.07]} pos={[0, 0.8, 0]} color={p.ink} />
      <Box size={[0.7, 0.5, 0.06]} pos={[0, 1.5, 0]} color={accent ?? p.gold} />
      <Box size={[0.5, 0.08, 0.02]} pos={[0, 1.55, 0.04]} color={p.ink} cast={false} />
      <Box size={[0.36, 0.08, 0.02]} pos={[0, 1.4, 0.04]} color={p.ink} cast={false} />
    </group>
  );
}

export function Bench({ p, position = [0, 0, 0], rotationY = 0, accent }: P) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Box size={[1.4, 0.08, 0.45]} pos={[0, 0.45, 0]} color={accent ?? p.gold} />
      <Box size={[1.4, 0.35, 0.06]} pos={[0, 0.7, -0.2]} color={accent ?? p.gold} />
      <Box size={[0.08, 0.45, 0.4]} pos={[-0.6, 0.22, 0]} color={p.ink} />
      <Box size={[0.08, 0.45, 0.4]} pos={[0.6, 0.22, 0]} color={p.ink} />
    </group>
  );
}

/** Una persona sencilla: cuerpo redondeado y cabeza. El jefe lleva un aro dorado. */
export function Person({ p, position = [0, 0, 0], rotationY = 0, accent, boss = false }: P & { boss?: boolean }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.5, 4, 8]} />
        <meshLambertMaterial color={accent ?? p.cobalt} flatShading />
      </mesh>
      <mesh position={[0, 1.08, 0]} castShadow>
        <icosahedronGeometry args={[0.17, 1]} />
        <meshLambertMaterial color="#f0c39f" flatShading />
      </mesh>
      <mesh position={[0, 1.17, -0.03]} scale={[1.05, 0.6, 1.05]} castShadow>
        <icosahedronGeometry args={[0.17, 1]} />
        <meshLambertMaterial color={p.ink} flatShading />
      </mesh>
      {boss && (
        <mesh position={[0, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.035, 8, 20]} />
          <meshBasicMaterial color={p.gold} />
        </mesh>
      )}
    </group>
  );
}

export const PROPS = { Counter, Board, Table, Shelf, Sofa, Bed, Machine, Treadmill, Desk, Plant, Suitcase, Boxes, Dumbbells, QueuePosts, Sign, Bench };
export type PropName = keyof typeof PROPS;
