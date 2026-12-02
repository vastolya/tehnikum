import { ASPECT, FOCAL, RADIUS } from "./config";

// Фрагмент — настоящий многоугольник в пространстве: сдвиг, глубина, повороты вокруг трёх осей и разлёт
// берутся из текстуры симуляции (строка 0: x, y, поворот в плоскости, разлёт; строка 1: глубина, наклоны по x и y).
export const vertexShader = /* glsl */ `
  uniform sampler2D motionMap;
  uniform float pieceCount;
  attribute float piece;
  attribute vec2 center;
  varying vec2 vUv;
  varying float vScatter;
  varying float vShade;
  const float aspect = ${ASPECT.toFixed(6)};
  const float focal = ${FOCAL.toFixed(2)};

  void main() {
    float u = (piece + 0.5) / pieceCount;
    vec4 motion = texture2D(motionMap, vec2(u, 0.25));
    vec4 depth = texture2D(motionMap, vec2(u, 0.75));
    vec2 uv = position.xy;
    vec3 p = vec3((uv - center) * vec2(aspect, 1.0) * (1.0 - 0.16 * motion.w), 0.0);
    float cx = cos(depth.y), sx = sin(depth.y), cy = cos(depth.z), sy = sin(depth.z), cz = cos(motion.z), sz = sin(motion.z);
    mat3 rotation = mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0)
      * mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy)
      * mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
    p = rotation * p;
    p.z += depth.x;
    // Перспектива вокруг центра фрагмента: ближние крупнее, дальние мельче.
    vec2 local = p.xy * focal / (focal - p.z) + motion.xy;
    vec2 placed = center + local / vec2(aspect, 1.0);
    gl_Position = vec4(placed * 2.0 - 1.0, 0.0, 1.0);
    vUv = uv;
    vScatter = motion.w;
    // Свет: повёрнутое к зрителю стекло ярче, ребром и вдали — темнее.
    float facing = abs((rotation * vec3(0.0, 0.0, 1.0)).z);
    vShade = (0.55 + 0.45 * facing) * clamp(1.0 + depth.x * 1.2, 0.55, 1.15);
  }
`;
export const fragmentShader = /* glsl */ `
  uniform sampler2D illustration;
  varying vec2 vUv;
  varying float vScatter;
  varying float vShade;
  void main() {
    // Иллюстрация немного насыщеннее оригинала; разлетевшиеся стёкла чуть светлее.
    vec3 source = texture2D(illustration, vUv).rgb;
    float luminance = dot(source, vec3(0.2126, 0.7152, 0.0722));
    vec3 color = clamp(mix(vec3(luminance), source, 1.25), 0.0, 1.0) * 0.85;
    gl_FragColor = vec4(mix(color, vec3(1.0), 0.12 * vScatter) * vShade, 1.0);
  }
`;

// Второй проход: несобранная часть размыта, рваные края разлетевшихся фрагментов не видны.
export const blurVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
export const blurFragment = /* glsl */ `
  uniform sampler2D frame;
  uniform vec2 texel;
  uniform float maxRadius;
  uniform vec2 focus;
  uniform float time;
  uniform float strength;
  varying vec2 vUv;
  const float GOLDEN = 2.39996323;
  const float aspect = ${ASPECT.toFixed(6)};
  const float spot = ${RADIUS.toFixed(3)};
  void main() {
    // Пятно света: своё движение (отдельно от пятна сборки), волнистый дышащий край, внутри резко, снаружи размыто.
    // Центр пятна движется отдельно от зоны сборки (см. MosaicIllustration).
    vec2 p = vUv * vec2(aspect, 1.0);
    vec2 d = p - focus * vec2(aspect, 1.0);
    float a = atan(d.y, d.x);
    float wobble = 1.0 + 0.16 * sin(3.0 * a + time * 0.9) + 0.09 * sin(5.0 * a - time * 1.3 + 1.7) + 0.06 * sin(2.0 * a + time * 0.5 + 4.0);
    float reach = length(d) + 0.05 * sin(p.x * 7.0 + time * 0.8) * sin(p.y * 6.0 - time * 0.6);
    wobble *= 1.0 + 0.1 * sin(time * 0.5);
    // Свет (затемнение) и фокус (резкость) — два пятна с общим центром и краем; фокус меньше света.
    float shade = strength * smoothstep(spot * 0.65 * wobble, spot * 1.2 * wobble, reach);
    float blur = strength * smoothstep(spot * 0.4 * wobble, spot * 0.9 * wobble, reach);
    // Внутри фокуса размывать нечего — экономим выборки.
    if (blur < 0.004) {
      gl_FragColor = vec4(texture2D(frame, vUv).rgb, 1.0);
      #include <colorspace_fragment>
      return;
    }
    float radius = maxRadius * blur;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 32; i++) {
      float f = float(i) + 0.5;
      float a = f * GOLDEN;
      sum += texture2D(frame, vUv + vec2(cos(a), sin(a)) * sqrt(f / 32.0) * radius * texel).rgb;
    }
    // Размытие смешано с затемнением: несобранная часть уходит в тень.
    gl_FragColor = vec4(sum / 32.0 * (1.0 - 0.15 * shade), 1.0);
    #include <colorspace_fragment>
  }
`;
