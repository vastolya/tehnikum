import * as THREE from "three";
import { HOLD } from "./config";

export type PieceData = { width: number; height: number; pieces: { area: number; center: [number, number]; shapes: number[][][] }[] };

// Видимая часть полотна в UV: на узких экранах видна только середина иллюстрации.
export type View = { left: number; right: number; bottom: number; top: number };
export const autoPointer = (t: number, view: View) => new THREE.Vector2(
  view.left + (view.right - view.left) * (0.62 + 0.22 * Math.sin(t * 0.11)),
  view.bottom + (view.top - view.bottom) * (0.55 + 0.2 * Math.sin(t * 0.16 + 1.2)),
);
const random = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Треугольники всех фрагментов в одной геометрии; порядок фрагментов — порядок отрисовки.
export function buildPieces({ width, height, pieces }: PieceData) {
  const count = pieces.length;
  const positions: number[] = [], pieceIndex: number[] = [], centers: number[] = [], indices: number[] = [];
  const center = new Float32Array(count * 2), radius = new Float32Array(count), seed = new Float32Array(count);
  const toVectors = (flat: number[]) => {
    const points: THREE.Vector2[] = [];
    for (let i = 0; i < flat.length; i += 2) points.push(new THREE.Vector2(flat[i] / width, 1 - flat[i + 1] / height));
    return points;
  };
  pieces.forEach((piece, n) => {
    const cx = piece.center[0] / width, cy = 1 - piece.center[1] / height;
    center.set([cx, cy], n * 2);
    radius[n] = Math.sqrt(piece.area) / height * 0.55;
    seed[n] = random(n + 1);
    // Каждая часть фрагмента — внешний контур и его дыры.
    for (const [outerFlat, ...holesFlat] of piece.shapes) {
      const outer = toVectors(outerFlat), holes = holesFlat.map(toVectors);
      const base = positions.length / 3;
      for (const point of [outer, ...holes].flat()) {
        positions.push(point.x, point.y, 0);
        pieceIndex.push(n);
        centers.push(cx, cy);
      }
      for (const face of THREE.ShapeUtils.triangulateShape(outer, holes)) indices.push(base + face[0], base + face[1], base + face[2]);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("piece", new THREE.Float32BufferAttribute(pieceIndex, 1));
  geometry.setAttribute("center", new THREE.Float32BufferAttribute(centers, 2));
  geometry.setIndex(indices);
  return { count, geometry, center, radius, seed };
}

// Симуляция: пружина тянет фрагмент домой, соседи расталкивают друг друга, лёгкие отлетают сильнее.
// Около курсора отталкивание гаснет, пружина жёсткая — фрагменты собираются. Единицы — доли высоты.
export function createSimulation({ count, center, radius, seed }: { count: number; center: Float32Array; radius: Float32Array; seed: Float32Array }, { aspect, radius: spot }: { aspect: number; radius: number }) {
  const homeX = new Float32Array(count), homeY = new Float32Array(count);
  for (let i = 0; i < count; i++) { homeX[i] = center[i * 2] * aspect; homeY[i] = center[i * 2 + 1]; }
  const offsetX = new Float32Array(count), offsetY = new Float32Array(count);
  const velocityX = new Float32Array(count), velocityY = new Float32Array(count);
  const angle = new Float32Array(count), spin = new Float32Array(count), scatter = new Float32Array(count);
  const forceX = new Float32Array(count), forceY = new Float32Array(count), torque = new Float32Array(count);
  const lastNear = new Float32Array(count).fill(-Infinity);
  const offsetZ = new Float32Array(count), velocityZ = new Float32Array(count);
  const tiltX = new Float32Array(count), tiltY = new Float32Array(count), tiltSpinX = new Float32Array(count), tiltSpinY = new Float32Array(count);
  const motion = new Float32Array(count * 8);
  // Скорость сборки у каждого своя: одни прилетают сразу, другие догоняют.
  const gatherRate = new Float32Array(count), homeStiffness = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = random(seed[i] * 37 + 5);
    gatherRate[i] = 2.5 + 26 * r * r;
    homeStiffness[i] = 70 + 190 * random(seed[i] * 19 + 2);
  }
  const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

  const step = (dt: number, time: number, pointer: THREE.Vector2, spread: number) => {
    const px = pointer.x * aspect, py = pointer.y;
    for (let i = 0; i < count; i++) {
      // Вне зоны сборки фрагмент разлетается полностью, без «чуть надорванных» промежуточных состояний:
      // переход узкий, его край у каждого фрагмента немного свой.
      const target = spread * smoothstep(spot * (0.7 + seed[i] * 0.14), spot * (0.87 + seed[i] * 0.17), Math.hypot(homeX[i] - px, homeY[i] - py));
      if (target < 0.3) lastNear[i] = time;
      // Собираются каждый со своей скоростью (от почти мгновенной до неторопливой); разлетаются неспешно.
      if (target < scatter[i]) scatter[i] += (target - scatter[i]) * (1 - Math.exp(-dt * gatherRate[i]));
      else if (time - lastNear[i] > HOLD + seed[i] * 0.1 || spread === 0) scatter[i] += (target - scatter[i]) * (1 - Math.exp(-dt * 2));
      forceX[i] = 0; forceY[i] = 0; torque[i] = 0;
    }
    for (let i = 0; i < count; i++) {
      if (scatter[i] < 0.01) continue;
      const xi = homeX[i] + offsetX[i], yi = homeY[i] + offsetY[i];
      for (let j = i + 1; j < count; j++) {
        if (scatter[j] < 0.01) continue;
        const range = (radius[i] + radius[j]) * 1.6;
        let dx = xi - homeX[j] - offsetX[j], dy = yi - homeY[j] - offsetY[j];
        if (Math.abs(dx) > range || Math.abs(dy) > range) continue;
        let distance = Math.hypot(dx, dy);
        if (distance >= range) continue;
        if (distance < 1e-5) { dx = Math.cos(seed[i] * 6.28); dy = Math.sin(seed[i] * 6.28); distance = 1; }
        const push = (range - distance) / range * 0.7 * Math.sqrt(scatter[i] * scatter[j]);
        const mi = radius[i] * radius[i], mj = radius[j] * radius[j];
        const nx = dx / distance, ny = dy / distance;
        forceX[i] += nx * push * mj / (mi + mj); forceY[i] += ny * push * mj / (mi + mj);
        forceX[j] -= nx * push * mi / (mi + mj); forceY[j] -= ny * push * mi / (mi + mj);
        // Касательный толчок закручивает фрагменты в разные стороны.
        torque[i] += (seed[j] - 0.5) * push * 6; torque[j] -= (seed[i] - 0.5) * push * 6;
      }
    }
    for (let i = 0; i < count; i++) {
      const s = scatter[i];
      const stiffness = homeStiffness[i] + (3.5 - homeStiffness[i]) * s;
      const damping = 2 * Math.sqrt(stiffness) * (1 - 0.6 * s);
      const light = 1 / (1 + radius[i] * 18);
      // Блуждание: разлетевшиеся фрагменты не замирают на одинаковом расстоянии.
      const wanderX = Math.sin(time * (0.5 + seed[i]) + seed[i] * 40) * 0.025 * s * light;
      const wanderY = Math.cos(time * (0.4 + seed[i] * 0.8) + seed[i] * 17) * 0.025 * s * light;
      velocityX[i] += (forceX[i] + wanderX - stiffness * offsetX[i] - damping * velocityX[i]) * dt;
      velocityY[i] += (forceY[i] + wanderY - stiffness * offsetY[i] - damping * velocityY[i]) * dt;
      offsetX[i] += velocityX[i] * dt;
      offsetY[i] += velocityY[i] * dt;
      // Вращение: разлетевшиеся фрагменты крутятся вокруг себя (крупные медленнее), собранные возвращаются
      // к нулю кратчайшим путём — углы держатся в пределах ±π.
      const free = 1 - s;
      const rotationStiffness = 220 * free * free;
      const rotationDamping = 2 * Math.sqrt(rotationStiffness) + 1.5;
      const second = random(seed[i] * 91 + 3), third = random(seed[i] * 57 + 11);
      // Разлетевшиеся крутятся в пустоте все, крупные медленнее.
      const drive = s * (0.5 + 2.8 * light * light);
      spin[i] += (torque[i] * light - rotationStiffness * wrap(angle[i]) - rotationDamping * (spin[i] - drive * (second - 0.5))) * dt;
      angle[i] = wrap(angle[i] + spin[i] * dt);
      tiltSpinX[i] += (-rotationStiffness * tiltX[i] - rotationDamping * (tiltSpinX[i] - drive * (third - 0.5) * 2)) * dt;
      tiltSpinY[i] += (-rotationStiffness * tiltY[i] - rotationDamping * (tiltSpinY[i] - drive * (second - third))) * dt;
      tiltX[i] = wrap(tiltX[i] + tiltSpinX[i] * dt);
      tiltY[i] = wrap(tiltY[i] + tiltSpinY[i] * dt);
      // Глубина: каждый фрагмент уходит вглубь или выходит вперёд и медленно плавает.
      const targetZ = s * light * ((third - 0.65) * 0.9 + Math.sin(time * (0.3 + second * 0.5) + seed[i] * 23) * 0.15);
      velocityZ[i] += (stiffness * (targetZ - offsetZ[i]) - damping * velocityZ[i]) * dt;
      offsetZ[i] += velocityZ[i] * dt;
      motion[i * 4] = offsetX[i]; motion[i * 4 + 1] = offsetY[i]; motion[i * 4 + 2] = angle[i]; motion[i * 4 + 3] = s;
      motion[(count + i) * 4] = offsetZ[i]; motion[(count + i) * 4 + 1] = tiltX[i]; motion[(count + i) * 4 + 2] = tiltY[i];
    }
  };
  return { motion, step };
}
