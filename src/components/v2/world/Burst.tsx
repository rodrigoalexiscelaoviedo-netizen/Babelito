import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Un estallido corto de cubitos de colores: el "¡bien!" de un ladrillo que encaja. */
export default function Burst({ at, colors, onDone }: { at: [number, number, number]; colors: string[]; onDone?: () => void }) {
  const group = useRef<THREE.Group>(null);
  const life = useRef(0);
  const parts = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const j = ((i * 37) % 11) / 11; // variación fija, sin azar en el render
        return {
          v: new THREE.Vector3(Math.cos(a) * (1.2 + j), 2 + j * 1.6, Math.sin(a) * (1.2 + j)),
          color: colors[i % colors.length],
          spin: 2 + j * 5,
        };
      }),
    [colors]
  );
  useFrame((_, delta) => {
    life.current += delta;
    const g = group.current;
    if (!g) return;
    g.children.forEach((m, i) => {
      const p = parts[i];
      p.v.y -= 6 * delta;
      m.position.addScaledVector(p.v, delta);
      m.rotation.x += p.spin * delta;
      m.rotation.y += p.spin * delta;
      const s = Math.max(0, 1 - life.current / 0.8);
      m.scale.setScalar(s);
    });
    if (life.current > 0.85) onDone?.();
  });
  return (
    <group ref={group} position={at}>
      {parts.map((p, i) => (
        <mesh key={i}>
          <boxGeometry args={[0.09, 0.09, 0.09]} />
          <meshBasicMaterial color={p.color} />
        </mesh>
      ))}
    </group>
  );
}
