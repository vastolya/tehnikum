import { useCallback, useEffect, useRef, type RefObject } from "react";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Нативный <dialog> с плавным появлением и исчезновением. Повторное закрытие во время анимации игнорируется;
// onClosed вызывается после фактического закрытия.
export function useFadeDialog(dialogRef: RefObject<HTMLDialogElement | null>, { openMs = 400, closeMs = 400, closeEasing = "ease-in" } = {}) {
  const animationRef = useRef<Animation | null>(null);
  const closingRef = useRef(false);

  useEffect(() => () => animationRef.current?.cancel(), []);

  const open = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return false;
    animationRef.current?.cancel();
    closingRef.current = false;
    dialog.showModal();
    animationRef.current = dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reducedMotion() ? 0 : openMs, easing: "ease-out" });
    return true;
  }, [dialogRef, openMs]);

  const close = useCallback((onClosed?: () => void) => {
    const dialog = dialogRef.current;
    if (!dialog?.open || closingRef.current) return false;
    closingRef.current = true;
    const opacity = getComputedStyle(dialog).opacity;
    animationRef.current?.cancel();
    const animation = dialog.animate([{ opacity }, { opacity: 0 }], { duration: reducedMotion() ? 0 : closeMs, easing: closeEasing, fill: "forwards" });
    animationRef.current = animation;
    animation.finished.then(() => {
      dialog.close();
      animation.cancel();
      closingRef.current = false;
      onClosed?.();
    }).catch(() => {});
    return true;
  }, [dialogRef, closeMs, closeEasing]);

  // Мгновенное закрытие без анимации (например, при навигации по истории).
  const dismiss = useCallback(() => {
    animationRef.current?.cancel();
    closingRef.current = false;
    dialogRef.current?.close();
  }, [dialogRef]);

  return { open, close, dismiss };
}
