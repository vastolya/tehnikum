"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Header from "@/components/Header/Header";
import Hero from "@/components/Hero/Hero";
import Gallery from "@/components/Gallery/Gallery";
import Events from "@/components/Events/Events";
import Franchise from "@/components/Franchise/Franchise";
import FranchiseDetails from "@/components/Franchise/FranchiseDetails";
import ContactDialog, { type ContactKind } from "@/components/Franchise/ContactDialog";
import Partners from "@/components/Partners/Partners";
import ClosingSlide from "@/components/ClosingSlide/ClosingSlide";
import CloseIcon from "@/components/ui/CloseIcon";
import PhotoShade from "@/components/ui/PhotoShade";
import { events, type BistroEvent } from "@/data/events";
import { revealText } from "@/lib/reveal-text";
import { useFadeDialog } from "@/lib/use-fade-dialog";

const slides = [
  { id: "hero", label: "Главная" },
  { id: "gallery", label: "Галерея" },
  { id: "events", label: "События" },
  { id: "franchise", label: "Франшиза" },
  { id: "partners", label: "Партнёры" },
  { id: "footer", label: "Техникум" },
] as const;

export default function HomePresentation() {
  const [active, setActive] = useState(0);
  const [detailsSequence, setDetailsSequence] = useState(0);
  // Окно подробностей показывает событие или, если событие не выбрано, франшизу.
  const [selectedEvent, setSelectedEvent] = useState<BistroEvent | null>(null);
  const [contactKind, setContactKind] = useState<ContactKind>("franchise");
  const activeRef = useRef(0);
  const viewportRef = useRef<HTMLElement>(null);
  const detailsDialogRef = useRef<HTMLDialogElement>(null);
  const contactDialogRef = useRef<HTMLDialogElement>(null);
  const detailsTextAnimationsRef = useRef<Animation[]>([]);
  const lockedUntil = useRef(0);
  const detailsDialog = useFadeDialog(detailsDialogRef);
  const contactDialog = useFadeDialog(contactDialogRef, { closeMs: 650, closeEasing: "ease-in-out" });

  useLayoutEffect(() => {
    if (slides[active].id === "events") return;
    const section = viewportRef.current?.querySelector(`#${slides[active].id}`);
    const animations = section ? revealText(section) : [];
    return () => animations.forEach((animation) => animation.cancel());
  }, [active]);

  useLayoutEffect(() => {
    const dialog = detailsDialogRef.current;
    if (detailsSequence === 0 || !dialog?.open) return;
    detailsTextAnimationsRef.current = revealText(dialog);
    return () => detailsTextAnimationsRef.current.forEach((animation) => animation.cancel());
  }, [detailsSequence]);

  function openDetails(event?: BistroEvent, updateHistory = true) {
    if (detailsDialogRef.current?.open) return;
    setSelectedEvent(event ?? null);
    if (event && updateHistory) window.history.pushState(null, "", `#events/${event.id}`);
    setDetailsSequence((sequence) => sequence + 1);
    detailsDialog.open();
  }

  function closeDetails() {
    const closing = detailsDialog.close(() => detailsTextAnimationsRef.current.forEach((animation) => animation.cancel()));
    if (closing && window.location.hash.startsWith("#events/")) window.history.replaceState(null, "", "#events");
  }

  function openContact(kind: ContactKind = "franchise") {
    if (contactDialogRef.current?.open) return;
    setContactKind(kind);
    contactDialog.open();
  }

  const selectSlide = useCallback((index: number, focus = false, updateHistory = true) => {
    const next = Math.max(0, Math.min(slides.length - 1, index));
    activeRef.current = next;
    setActive(next);
    lockedUntil.current = performance.now() + 440;
    if (updateHistory && window.location.hash !== `#${slides[next].id}`) {
      window.history.pushState(null, "", `#${slides[next].id}`);
    }
    if (focus) requestAnimationFrame(() => document.getElementById(slides[next].id)?.focus({ preventScroll: true }));
  }, []);

  const navigate = useCallback((id: string) => {
    const index = slides.findIndex((slide) => slide.id === id);
    if (index >= 0) selectSlide(index, true);
  }, [selectSlide]);

  const syncEventRef = useRef<(event: BistroEvent | undefined) => void>(() => {});
  useEffect(() => { syncEventRef.current = (event) => {
    const dialog = detailsDialogRef.current;
    if (event) {
      if (dialog?.open) {
        setSelectedEvent(event);
        setDetailsSequence((sequence) => sequence + 1);
      } else openDetails(event, false);
    } else if (dialog?.open && selectedEvent) detailsDialog.dismiss();
  }; });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    let wheelTotal = 0;
    let lastWheel = 0;
    let lastDelta = 0;
    let gestureConsumed = false;
    let touchStart: { x: number; y: number } | null = null;
    const menuOpen = () => Boolean(document.querySelector("dialog[open]"));
    const syncHash = () => {
      const event = events.find((item) => `#events/${item.id}` === window.location.hash);
      const index = event ? slides.findIndex((slide) => slide.id === "events") : slides.findIndex((slide) => `#${slide.id}` === window.location.hash);
      selectSlide(index < 0 ? 0 : index, false, false);
      syncEventRef.current(event);
    };
    const wheel = (event: WheelEvent) => {
      if (menuOpen() || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1);
      if (delta === 0) return;
      // Re-arm on a short pause, reversal, or fresh impulse after the momentum tail.
      const freshGesture = gap > 90 || Math.sign(delta) !== Math.sign(lastDelta) || (Math.abs(lastDelta) < 8 && Math.abs(delta) >= 18);
      lastDelta = delta;
      if (freshGesture) { wheelTotal = 0; gestureConsumed = false; }
      if (now < lockedUntil.current || gestureConsumed) return;
      if (Math.sign(delta) !== Math.sign(wheelTotal)) wheelTotal = 0;
      wheelTotal += delta;
      if (Math.abs(wheelTotal) >= 18) {
        selectSlide(activeRef.current + Math.sign(wheelTotal));
        wheelTotal = 0;
        gestureConsumed = true;
      }
    };
    const keydown = (event: KeyboardEvent) => {
      if (menuOpen() || event.altKey || event.ctrlKey || event.metaKey || (event.target instanceof Element && event.target.closest("a, button, input, textarea, select, [contenteditable=true]"))) return;
      let next: number;
      if (["ArrowDown", "PageDown", " "].includes(event.key)) next = activeRef.current + (event.shiftKey ? -1 : 1);
      else if (["ArrowUp", "PageUp"].includes(event.key)) next = activeRef.current - 1;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = slides.length - 1;
      else return;
      event.preventDefault();
      if (performance.now() >= lockedUntil.current) selectSlide(next, true);
    };
    const touchstart = (event: TouchEvent) => {
      touchStart = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    };
    const touchend = (event: TouchEvent) => {
      if (!touchStart || menuOpen() || performance.now() < lockedUntil.current) return;
      const touch = event.changedTouches[0];
      const dy = touchStart.y - touch.clientY;
      const dx = touchStart.x - touch.clientX;
      touchStart = null;
      if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx)) selectSlide(activeRef.current + Math.sign(dy));
    };
    syncHash();
    viewport.addEventListener("wheel", wheel, { passive: false });
    viewport.addEventListener("touchstart", touchstart, { passive: true });
    viewport.addEventListener("touchend", touchend, { passive: true });
    window.addEventListener("keydown", keydown);
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    return () => {
      viewport.removeEventListener("wheel", wheel);
      viewport.removeEventListener("touchstart", touchstart);
      viewport.removeEventListener("touchend", touchend);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("popstate", syncHash);
    };
  }, [selectSlide]);

  return (
    <div className="fixed inset-0 isolate overflow-clip bg-black text-white">
      <Header activeId={slides[active].id} onNavigate={navigate} />
      <main ref={viewportRef} aria-label="Презентация Техникума" className="absolute inset-0 touch-pan-y touch-pinch-zoom overflow-clip">
        {slides.map((slide, index) => (
          <section key={slide.id} id={slide.id} inert={index !== active} tabIndex={-1} aria-label={slide.label} aria-roledescription="слайд" style={{ opacity: index === active ? 1 : 0, zIndex: index === active ? 1 : 0, pointerEvents: index === active ? "auto" : "none" }} className="absolute inset-0 isolate overflow-clip bg-black outline-none transition-opacity duration-400 ease-in-out motion-reduce:transition-none">
            {slide.id === "hero" ? (
              <Hero active={index === active} />
            ) : slide.id === "gallery" ? (
              <Gallery active={index === active} />
            ) : slide.id === "events" ? (
              <Events key={selectedEvent?.id ?? "events"} initialEventId={selectedEvent?.id} active={index === active} onDetails={openDetails} />
            ) : slide.id === "franchise" ? (
              <Franchise onDetails={() => openDetails()} onContact={() => openContact()} />
            ) : slide.id === "partners" ? (
              <Partners onContact={() => openContact("partners")} />
            ) : (
              <ClosingSlide active={index === active} />
            )}
          </section>
        ))}
      </main>
      <dialog ref={detailsDialogRef} aria-labelledby="details-title" onCancel={(event) => { event.preventDefault(); closeDetails(); }} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-black p-0 text-white backdrop:bg-transparent">
        {selectedEvent && <><Image src={selectedEvent.image} alt="" fill sizes="100vw" loading="eager" className="object-cover object-[60%_center]" /><PhotoShade /></>}
        <div className="relative z-10 h-full overflow-y-auto overscroll-contain md:mr-24">
          <div className="mx-auto flex min-h-full max-w-[90rem] flex-col justify-center px-page-gutter py-24 md:px-[8vw] md:py-20">
            {selectedEvent ? <>
              <h2 data-reveal id="details-title" className="self-start border-b border-brand-red pb-2 font-brand text-4xl leading-tight font-light sm:text-5xl md:text-6xl">{selectedEvent.title}</h2>
              <p data-reveal className="mt-6 font-brand-mono text-sm leading-relaxed text-white/70">{selectedEvent.location}<br />{selectedEvent.eventDateLabel}</p>
              <div className="mt-8 max-w-4xl space-y-6 font-brand-mono text-base leading-[1.7] sm:mt-12 sm:text-xl md:text-2xl">
                {selectedEvent.paragraphs.map((paragraph) => <p data-reveal key={paragraph}>{paragraph}</p>)}
              </div>
            </> : <FranchiseDetails titleId="details-title" onContact={() => openContact()} />}
          </div>
        </div>
        <button type="button" autoFocus onClick={closeDetails} aria-label="Закрыть подробности" className="absolute top-4 right-4 z-20 grid size-14 cursor-pointer place-items-center bg-black text-white transition-colors hover:bg-brand-red focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white motion-reduce:transition-none md:inset-y-0 md:right-0 md:h-full md:w-24">
          <CloseIcon />
        </button>
      </dialog>
      <ContactDialog dialogRef={contactDialogRef} kind={contactKind} onClose={() => contactDialog.close()} />
    </div>
  );
}

