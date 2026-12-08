"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import MovingBackground from "@/components/ui/MovingBackground";
import type { MosaicArtwork } from "./config";
import { blurFragment, blurVertex, fragmentShader, vertexShader } from "./shaders";
import { autoPointer, buildPieces, createSimulation, type PieceData, type View } from "./simulation";

// Мозаичная иллюстрация: фрагменты разлетаются и вращаются в пространстве, под курсором собираются в картинку;
// вокруг курсора резкое и светлое пятно, остальное размыто. Родитель с data-motion-area задаёт область курсора.
// Только от ширины artwork.media (на узких экранах WebGL не создаётся); active — слайд виден; внутри <dialog> цикл идёт, только пока окно открыто.
// Вне экрана, на скрытой вкладке и при уменьшении движения цикл отрисовки остановлен.
export default function MosaicIllustration({ active, artwork }: { active: boolean; artwork: MosaicArtwork }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const syncRef = useRef<() => void>(() => {});
  const subscribe = useCallback((callback: () => void) => {
    const query = window.matchMedia(artwork.media);
    query.addEventListener("change", callback);
    return () => query.removeEventListener("change", callback);
  }, [artwork.media]);
  const desktop = useSyncExternalStore(subscribe, () => window.matchMedia(artwork.media).matches, () => false);

  useEffect(() => {
    activeRef.current = active;
    syncRef.current();
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!desktop) return;
    // Курсор отслеживается на всей интерактивной области (секции с data-motion-area), а не только на холсте.
    const area = canvas?.closest<HTMLElement>("[data-motion-area]") ?? canvas?.parentElement;
    if (!canvas || !area) return;
    const { aspect, transparent } = artwork;
    const dialog = canvas.closest("dialog");
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: transparent, antialias: true }); } catch { return; }
    renderer.setClearColor(transparent ? 0x000000 : 0xffffff, transparent ? 0 : 1);

    const illustration = new THREE.Texture();
    illustration.colorSpace = THREE.SRGBColorSpace;
    illustration.anisotropy = 4;
    illustration.premultiplyAlpha = true;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    camera.position.z = 1;
    const uniforms = { illustration: { value: illustration }, motionMap: { value: null as THREE.DataTexture | null }, pieceCount: { value: 1 }, aspect: { value: aspect } };
    // На прозрачном фоне фрагменты накладываются друг на друга с учётом прозрачности (цвет уже умножен на неё).
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, transparent, premultipliedAlpha: true });
    // Фрагменты рисуются в промежуточный кадр (линейный цвет, MSAA), затем выводятся с размытием.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthBuffer: false });
    const blurUniforms = { frame: { value: target.texture }, texel: { value: new THREE.Vector2(1, 1) }, maxRadius: { value: 12 }, focus: { value: new THREE.Vector2(0.62, 0.55) }, time: { value: 0 }, strength: { value: 1 }, aspect: { value: aspect }, fade: { value: artwork.fade }, spot: { value: artwork.radius } };
    const blurMaterial = new THREE.ShaderMaterial({ uniforms: blurUniforms, vertexShader: blurVertex, fragmentShader: blurFragment, defines: transparent ? { TRANSPARENT: "" } : {}, depthTest: false, depthWrite: false });
    const blurGeometry = new THREE.PlaneGeometry(2, 2);
    const blurScene = new THREE.Scene();
    blurScene.add(new THREE.Mesh(blurGeometry, blurMaterial));
    let geometry: THREE.BufferGeometry | null = null;
    let motionMap: THREE.DataTexture | null = null;
    let simulation: ReturnType<typeof createSimulation> | null = null;

    const render = () => {
      blurUniforms.focus.value.copy(light);
      blurUniforms.time.value = elapsed;
      blurUniforms.strength.value = reducedMotion.matches ? 0 : 1;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(blurScene, camera);
      canvas.style.opacity = "1";
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = new THREE.Vector2();
    const focus = new THREE.Vector2(0.62, 0.55); // центр сборки
    const light = new THREE.Vector2(0.62, 0.55); // центр пятна света
    // Собственное блуждание пятна вокруг курсора; amplitude в долях высоты.
    const drift = (t: number, amplitude: number, fx: number, fy: number, phase: number) =>
      new THREE.Vector2(Math.sin(t * fx + phase) * amplitude / aspect, Math.cos(t * fy + phase * 1.7) * amplitude);
    const view: View = { left: 0, right: 1, bottom: 0, top: 1 };
    let pointerInside = false;
    let pending = 2;
    let frame = 0, last = 0, elapsed = 0;
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    const advance = (delta: number) => {
      if (!simulation || !motionMap) return;
      // Шаг симуляции не больше 1/60 с, чтобы пружины оставались устойчивыми.
      const steps = Math.max(1, Math.ceil(delta / (1 / 60)));
      for (let s = 0; s < steps; s++) simulation.step(delta / steps, elapsed, focus, reducedMotion.matches ? 0 : 1);
      motionMap.needsUpdate = true;
    };
    // Холст в разрешении экрана: края многоугольников остаются чёткими.
    const measure = () => {
      const plane = canvas.getBoundingClientRect(), bounds = area.getBoundingClientRect();
      if (!plane.width || !plane.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, 4096 / plane.width);
      renderer.setPixelRatio(ratio);
      renderer.setSize(plane.width, plane.height, false);
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      target.setSize(size.x, size.y);
      blurUniforms.texel.value.set(1 / size.x, 1 / size.y);
      blurUniforms.maxRadius.value = 6.6 * ratio; // до 6,6 CSS-пикселя
      view.left = clamp((bounds.left - plane.left) / plane.width);
      view.right = clamp((bounds.right - plane.left) / plane.width);
      view.top = clamp(1 - (bounds.top - plane.top) / plane.height);
      view.bottom = clamp(1 - (bounds.bottom - plane.top) / plane.height);
      if (!frame && !pending) { focus.copy(autoPointer(elapsed, view)); light.copy(focus); render(); }
    };
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(area);

    const loop = (now: number) => {
      const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      elapsed += delta;
      // За курсором область сборки идёт с лёгкой инерцией, без мыши медленно бродит по видимой части.
      // Два пятна идут за курсором каждое по-своему: сборка — быстро и с мелким кружением,
      // свет — медленнее, с более широким и неспешным блужданием.
      const base = pointerInside ? pointer : autoPointer(elapsed, view);
      focus.lerp(base.clone().add(drift(elapsed, 0.07, 0.55, 0.73, 0)), 1 - Math.exp(-delta * (pointerInside ? 8 : 1.5)));
      light.lerp(base.clone().add(drift(elapsed, 0.14, 0.37, 0.29, 2.1)), 1 - Math.exp(-delta * (pointerInside ? 3 : 1)));
      advance(delta);
      render();
      frame = requestAnimationFrame(loop);
    };
    const sync = () => {
      if (pending) return;
      const running = activeRef.current && (!dialog || dialog.open) && !reducedMotion.matches && !document.hidden;
      if (running && !frame) { last = 0; frame = requestAnimationFrame(loop); }
      if (!running && frame) { cancelAnimationFrame(frame); frame = 0; }
      // При уменьшении движения картинка сразу показана собранной.
      if (!running && reducedMotion.matches) advance(2);
      if (!running) render();
    };
    syncRef.current = sync;
    const ready = () => {
      pending -= 1;
      if (pending) return;
      measure();
      focus.copy(autoPointer(0, view));
      light.copy(focus);
      sync();
    };

    const image = new window.Image();
    image.onload = () => {
      illustration.image = image;
      illustration.needsUpdate = true;
      ready();
    };
    image.src = artwork.image;
    let cancelled = false;
    fetch(artwork.pieces).then((response) => response.json() as Promise<PieceData>).then((data) => {
      if (cancelled) return;
      const pieces = buildPieces(data);
      simulation = createSimulation(pieces, artwork);
      motionMap = new THREE.DataTexture(simulation.motion, pieces.count, 2, THREE.RGBAFormat, THREE.FloatType);
      motionMap.needsUpdate = true;
      uniforms.motionMap.value = motionMap;
      uniforms.pieceCount.value = pieces.count;
      geometry = pieces.geometry;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      ready();
    }).catch(() => {});

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width, 1 - (event.clientY - rect.top) / rect.height);
      pointerInside = true;
    };
    const leave = () => { pointerInside = false; };
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    reducedMotion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    const dialogObserver = new MutationObserver(() => sync());
    if (dialog) dialogObserver.observe(dialog, { attributes: true, attributeFilter: ["open"] });

    return () => {
      cancelled = true;
      syncRef.current = () => {};
      resizeObserver.disconnect();
      dialogObserver.disconnect();
      cancelAnimationFrame(frame);
      image.onload = null;
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
      reducedMotion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      illustration.dispose(); motionMap?.dispose(); material.dispose(); geometry?.dispose();
      target.dispose(); blurMaterial.dispose(); blurGeometry.dispose(); renderer.dispose();
    };
  }, [desktop, artwork]);

  return (
    <div className={`absolute inset-0 ${artwork.hideBelow}`}>
      <MovingBackground>
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center overflow-hidden">
          {/* Полотно в пропорциях иллюстрации; растровая копия видна, пока WebGL не готов или недоступен. */}
          <div className={`relative max-w-none shrink-0 ${artwork.frame}`}>
            {artwork.fallback && <div className="absolute inset-0 bg-cover" style={{ backgroundImage: `url(${artwork.image})` }} />}
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000 motion-reduce:transition-none" />
          </div>
        </div>
      </MovingBackground>
    </div>
  );
}
