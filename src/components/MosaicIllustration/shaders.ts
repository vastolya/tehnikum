import { FOCAL } from "./config";

// Фрагмент — настоящий многоугольник в пространстве: сдвиг, глубина, повороты вокруг трёх осей и разлёт
// берутся из текстуры симуляции (строка 0: x, y, поворот в плоскости, разлёт; строка 1: глубина, наклоны по x и y).
export const vertexShader = /* glsl */ `
  uniform sampler2D motionMap;
  uniform float pieceCount;
  attribute float piece;
  attribute vec2 center;
  varying vec2 vUv;
  varying float vShade;
  uniform float aspect;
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
    // Свет: стекло ребром к зрителю и в глубине чуть темнее; собранное (без поворота и глубины) — в исходной яркости.
    float facing = abs((rotation * vec3(0.0, 0.0, 1.0)).z);
    vShade = (0.75 + 0.25 * facing) * clamp(1.0 + depth.x * 0.8, 0.75, 1.1);
  }
`;
export const fragmentShader = /* glsl */ `
  uniform sampler2D illustration;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    // Цвета оригинала без коррекции; меняется только яркость от поворота и глубины.
    // Текстура с умноженной прозрачностью (premultiplyAlpha): у непрозрачной иллюстрации альфа всегда 1.
    vec4 color = texture2D(illustration, vUv);
    gl_FragColor = vec4(color.rgb * vShade, color.a);
  }
`;

// Второй проход: несобранная часть размыта, рваные края разлетевшихся фрагментов не видны.
// Кадр с умноженной прозрачностью; TRANSPARENT — фон прозрачный, несобранная часть не темнеет, а тает.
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
  uniform float aspect;
  uniform float fade;
  uniform float spot;
  varying vec2 vUv;
  const float GOLDEN = 2.39996323;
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
    vec4 color;
    if (blur < 0.004) {
      color = texture2D(frame, vUv);
    } else {
      float radius = maxRadius * blur;
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 32; i++) {
        float f = float(i) + 0.5;
        float a = f * GOLDEN;
        sum += texture2D(frame, vUv + vec2(cos(a), sin(a)) * sqrt(f / 32.0) * radius * texel);
      }
      color = sum / 32.0;
    }
    // Размытие смешано с затемнением: несобранная часть уходит в тень (на прозрачном фоне — тает).
    float dim = 1.0 - fade * shade;
    #ifdef TRANSPARENT
      // В sRGB переводится цвет без умножения на прозрачность, потом умножается обратно.
      gl_FragColor = vec4(color.rgb / max(color.a, 1e-4), 1.0);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb, 1.0) * color.a * dim;
    #else
      gl_FragColor = vec4(color.rgb * dim, 1.0);
      #include <colorspace_fragment>
    #endif
  }
`;
