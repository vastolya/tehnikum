/* eslint-disable @typescript-eslint/no-require-imports */
// Контуры фрагментов мозаичной иллюстрации для MosaicIllustration (hero).
// 1. Фрагмент — область между чёрными контурами; резкая смена цвета без контура тоже разделяет фрагменты.
// 2. Тонкие полоски сглаживания и мелочь без «ядра» растворяются.
// 3. Каждый пиксель контура и растворённых мест отдаётся ближайшему фрагменту: фрагмент несёт свою половину
//    чёрной линии, собранная картинка совпадает с оригиналом.
// 4. Граница каждого фрагмента обводится, лесенка пикселей разглаживается в ровный многоугольник,
//    контур чуть расширяется, чтобы соседи перекрывались без швов.
// Выход: public/images/mosaic/pieces.json — фрагменты от крупных к мелким, координаты в пикселях исходника.
// Запуск из корня проекта: node scripts/mosaic-mask.cjs
const fs = require("fs");
const sharp = require("sharp");

const SOURCE = "public/images/mosaic/illustration.png";
const OUTPUT = "public/images/mosaic/pieces.json";
const EDGE = 60; // разница соседних пикселей, считающаяся границей
const CORE_RADIUS = 2; // пиксель — «ядро», если на этом расстоянии вокруг тот же фрагмент
const MIN_CORE = 12; // фрагменты с меньшим ядром — полоски и шум
const GROW = 2; // расширение контура в пикселях, перекрытие соседей
const CUT = 1.5; // наибольший срез угла при сглаживании, пикселей

(async () => {
  const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const count = width * height;
  const isLine = (p) => {
    const i = p * 3;
    const max = Math.max(data[i], data[i + 1], data[i + 2]);
    const min = Math.min(data[i], data[i + 1], data[i + 2]);
    return max < 55 && max - min < 18;
  };
  const differs = (a, b) => {
    const i = a * 3, j = b * 3;
    return Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]) > EDGE;
  };
  const neighbours = (p, x, y) => [x ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y ? p - width : -1, y < height - 1 ? p + width : -1];

  // 1. Заливка областей между контурами.
  const label = new Int32Array(count);
  const queue = new Int32Array(count);
  let regions = 0;
  for (let start = 0; start < count; start++) {
    if (label[start] || isLine(start)) continue;
    const id = ++regions;
    label[start] = id;
    let length = 1, cursor = 0;
    queue[0] = start;
    while (cursor < length) {
      const p = queue[cursor++], x = p % width, y = (p - x) / width;
      for (const n of neighbours(p, x, y)) {
        if (n < 0 || label[n] || isLine(n) || differs(p, n)) continue;
        label[n] = id;
        queue[length++] = n;
      }
    }
  }

  // 2. Ядро фрагмента: пиксели, вокруг которых на CORE_RADIUS тот же фрагмент.
  const core = new Int32Array(regions + 1);
  const r = CORE_RADIUS;
  const offsets = [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [r, -r], [-r, r], [-r, -r]];
  for (let y = r; y < height - r; y++) {
    for (let x = r; x < width - r; x++) {
      const id = label[y * width + x];
      if (id && offsets.every(([dx, dy]) => label[(y + dy) * width + x + dx] === id)) core[id]++;
    }
  }
  const remap = new Int32Array(regions + 1);
  let kept = 0;
  for (let id = 1; id <= regions; id++) if (core[id] >= MIN_CORE) remap[id] = ++kept;
  for (let p = 0; p < count; p++) label[p] = label[p] > 0 ? remap[label[p]] : 0;

  // 3. Контуры и растворённые места — ближайшему по прямой фрагменту (jump flooding, евклидово расстояние).
  //    Граница между соседями проходит ровно по середине чёрной линии, а не ступеньками по клеткам.
  let nearest = new Int32Array(count).fill(-1);
  for (let p = 0; p < count; p++) if (label[p]) nearest[p] = p;
  const distance = (p, q) => { const px = p % width, qx = q % width; return (px - qx) ** 2 + ((p - px) / width - (q - qx) / width) ** 2; };
  const steps = [];
  for (let k = 1 << Math.ceil(Math.log2(Math.max(width, height))); k >= 1; k >>= 1) steps.push(k);
  steps.push(2, 1);
  for (const k of steps) {
    const next = nearest.slice();
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        let best = next[p], bestDistance = best < 0 ? Infinity : distance(p, best);
        for (let dy = -k; dy <= k; dy += k) {
          const ny = y + dy;
          if (ny < 0 || ny >= height) continue;
          for (let dx = -k; dx <= k; dx += k) {
            const nx = x + dx;
            if ((!dx && !dy) || nx < 0 || nx >= width) continue;
            const seed = nearest[ny * width + nx];
            if (seed < 0) continue;
            const d = distance(p, seed);
            if (d < bestDistance) { bestDistance = d; best = seed; }
          }
        }
        next[p] = best;
      }
    }
    nearest = next;
  }
  for (let p = 0; p < count; p++) if (!label[p]) label[p] = label[nearest[p]];

  // Статистика фрагментов.
  const stats = Array.from({ length: kept + 1 }, () => ({ minX: width, maxX: 0, minY: height, maxY: 0, sumX: 0, sumY: 0, area: 0 }));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const s = stats[label[y * width + x]];
      if (x < s.minX) s.minX = x; if (x > s.maxX) s.maxX = x; if (y < s.minY) s.minY = y; if (y > s.maxY) s.maxY = y;
      s.sumX += x; s.sumY += y; s.area++;
    }
  }

  // 4. Обводка и сглаживание.
  const pieces = [];
  for (let id = 1; id <= kept; id++) {
    const s = stats[id];
    const ox = s.minX - GROW - 1, oy = s.minY - GROW - 1;
    const w = s.maxX - s.minX + 1 + (GROW + 1) * 2, h = s.maxY - s.minY + 1 + (GROW + 1) * 2;
    let grid = new Uint8Array(w * h);
    for (let y = s.minY; y <= s.maxY; y++) {
      for (let x = s.minX; x <= s.maxX; x++) if (label[y * width + x] === id) grid[(y - oy) * w + x - ox] = 1;
    }
    // Расширение квадратом GROW: по строкам, затем по столбцам.
    for (const horizontal of [true, false]) {
      const next = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!grid[y * w + x]) continue;
          for (let d = -GROW; d <= GROW; d++) {
            const nx = horizontal ? x + d : x, ny = horizontal ? y : y + d;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) next[ny * w + nx] = 1;
          }
        }
      }
      grid = next;
    }
    const contours = traceContours(grid, w, h).map((loop) => smooth(loop).map(([x, y]) => [x + ox, y + oy]));
    if (!contours.length) continue;
    // Внешние петли обходятся против часовой (площадь < 0 при оси y вниз), дыры — по часовой.
    // Фрагмент, касающийся себя по диагонали, может дать несколько внешних петель.
    const outers = contours.filter((loop) => area(loop) < 0).sort((a, b) => area(a) - area(b));
    const holes = contours.filter((loop) => area(loop) > 6);
    const shapes = outers.map((outer) => [outer]);
    for (const hole of holes) {
      const owner = shapes.find(([outer]) => contains(outer, hole[0]));
      if (owner) owner.push(hole);
    }
    pieces.push({
      area: s.area,
      center: [round(s.sumX / s.area + 0.5), round(s.sumY / s.area + 0.5)],
      shapes: shapes.map((loops) => loops.map((loop) => loop.flat().map(round))),
    });
  }
  pieces.sort((a, b) => b.area - a.area);
  fs.writeFileSync(OUTPUT, JSON.stringify({ width, height, pieces }));
  const points = pieces.reduce((sum, p) => sum + p.shapes.flat().reduce((t, loop) => t + loop.length / 2, 0), 0);
  console.log(`Фрагментов: ${pieces.length} (из ${regions} областей), точек: ${points}, ${(fs.statSync(OUTPUT).size / 1024).toFixed(0)} КБ`);
})();

const round = (v) => Math.round(v * 10) / 10;
const contains = (loop, [px, py]) => {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [xi, yi] = loop[i], [xj, yj] = loop[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const area = (loop) => loop.reduce((sum, [x, y], i) => { const [nx, ny] = loop[(i + 1) % loop.length]; return sum + x * ny - nx * y; }, 0) / 2;

// Границы клеток сетки: направленные рёбра с фрагментом слева, сцепленные в замкнутые петли.
function traceContours(grid, w, h) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && grid[y * w + x] === 1;
  const out = new Map();
  const add = (ax, ay, bx, by) => {
    const key = ay * (w + 1) + ax;
    const list = out.get(key);
    const edge = { ax, ay, bx, by, used: false };
    if (list) list.push(edge); else out.set(key, [edge]);
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x, y - 1)) add(x + 1, y, x, y);
      if (!inside(x, y + 1)) add(x, y + 1, x + 1, y + 1);
      if (!inside(x - 1, y)) add(x, y, x, y + 1);
      if (!inside(x + 1, y)) add(x + 1, y + 1, x + 1, y);
    }
  }
  const loops = [];
  for (const list of out.values()) {
    for (const first of list) {
      if (first.used) continue;
      const loop = [];
      let edge = first;
      while (edge && !edge.used) {
        edge.used = true;
        loop.push([edge.ax, edge.ay]);
        const candidates = (out.get(edge.by * (w + 1) + edge.bx) || []).filter((e) => !e.used);
        if (candidates.length > 1) {
          // На диагональном касании поворачиваем в одну и ту же сторону, чтобы петли не путались.
          const dx = edge.bx - edge.ax, dy = edge.by - edge.ay;
          candidates.sort((a, b) => ((b.bx - b.ax) * dy - (b.by - b.ay) * dx) - ((a.bx - a.ax) * dy - (a.by - a.ay) * dx));
        }
        edge = candidates[0];
      }
      if (loop.length >= 4) loops.push(loop);
    }
  }
  return loops;
}

// Лесенка пикселей → середины рёбер → упрощение → сглаживание Чайкина → лёгкое упрощение.
// Срез угла не длиннее CUT пикселей, иначе на длинных прямых рёбрах углы скругляются заметно.
function smooth(loop) {
  const mids = loop.map(([x, y], i) => { const [nx, ny] = loop[(i + 1) % loop.length]; return [(x + nx) / 2, (y + ny) / 2]; });
  let points = simplify(mids, 0.6);
  for (let k = 0; k < 2; k++) {
    const next = [];
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      const t = Math.min(0.25, CUT / (Math.hypot(nx - x, ny - y) || 1));
      next.push([x + (nx - x) * t, y + (ny - y) * t], [nx + (x - nx) * t, ny + (y - ny) * t]);
    });
    points = next;
  }
  return simplify(points, 0.12);
}

// Дуглас — Пекер для замкнутой петли: делим её на две половины по самой дальней точке от начала.
function simplify(points, tolerance) {
  if (points.length < 4) return points;
  let far = 0, best = -1;
  points.forEach(([x, y], i) => { const d = (x - points[0][0]) ** 2 + (y - points[0][1]) ** 2; if (d > best) { best = d; far = i; } });
  const half = (from, to) => {
    const keep = new Uint8Array(points.length);
    const stack = [[from, to]];
    keep[from] = keep[to % points.length] = 1;
    while (stack.length) {
      const [a, b] = stack.pop();
      const [ax, ay] = points[a], [bx, by] = points[b % points.length];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      let index = -1, max = tolerance;
      for (let i = a + 1; i < b; i++) {
        const [px, py] = points[i % points.length];
        const d = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
        if (d > max) { max = d; index = i; }
      }
      if (index >= 0) { keep[index % points.length] = 1; stack.push([a, index], [index, b]); }
    }
    return keep;
  };
  const first = half(0, far), second = half(far, points.length);
  return points.filter((_, i) => first[i] || second[i]);
}
