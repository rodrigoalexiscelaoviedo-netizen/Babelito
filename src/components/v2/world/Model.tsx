import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type V3 = [number, number, number];

/**
 * Una pieza de un mueble. `s` según la forma:
 *  - box / soft (cantos redondeados): ancho, alto, fondo
 *  - cyl: radio de arriba, radio de abajo, alto
 *  - ball: radios en x, y, z
 */
export interface Part {
  g?: "box" | "soft" | "cyl" | "ball";
  s: V3;
  at: V3;
  r?: V3;
  c: string;
  /** Dónde se apoya el mueble al que pertenece: [x, y, z, giro], de adentro hacia afuera. */
  xf?: [number, number, number, number][];
}

function build(parts: Part[]): THREE.BufferGeometry {
  const color = new THREE.Color();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const list = parts.map(({ g = "box", s, at, r = [0, 0, 0], c, xf }) => {
    const raw =
      g === "cyl"
        ? new THREE.CylinderGeometry(s[0], s[1], s[2], 20)
        : g === "ball"
          ? new THREE.SphereGeometry(1, 14, 10).scale(...s)
          : g === "soft"
            ? new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(0.05, Math.min(...s) * 0.45))
            : new THREE.BoxGeometry(...s);
    const geo = raw.index ? raw.toNonIndexed() : raw;
    if (geo !== raw) raw.dispose();
    geo.deleteAttribute("uv");
    geo.applyMatrix4(m.compose(new THREE.Vector3(...at), q.setFromEuler(e.set(...r)), one));
    for (const [x, y, z, ry] of xf ?? []) geo.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), one));
    color.set(c);
    const n = geo.getAttribute("position").count;
    const cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.toArray(cols, i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    return geo;
  });
  const out = mergeGeometries(list) ?? new THREE.BufferGeometry();
  list.forEach((x) => x.dispose());
  return out;
}

/** Un mueble hecho de muchas piezas que la placa dibuja de una sola vez (importa en el celular). */
export default function Model({ parts, position, rotationY = 0, cast = true }: { parts: Part[]; position?: V3; rotationY?: number; cast?: boolean }) {
  const geo = useMemo(() => build(parts), [parts]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position={position} rotation={[0, rotationY, 0]} castShadow={cast} receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}
