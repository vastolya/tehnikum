import Image from "next/image";
import { HERO_MOSAIC } from "@/components/MosaicIllustration/config";
import MosaicIllustration from "@/components/MosaicIllustration/MosaicIllustration";
import { ActionLink } from "@/components/ui/ActionButton";
import CornerShade from "@/components/ui/CornerShade";
import PhotoShade from "@/components/ui/PhotoShade";
import { SlideLead, SlideTitle } from "@/components/ui/SlideText";

export default function Hero({ active }: { active: boolean }) {
  return (
    <section data-motion-area aria-labelledby="hero-title" className="relative isolate flex h-full min-h-0 flex-col overflow-hidden bg-black">
      {/* Телефон: анимация кухни (при уменьшении движения — постер). Lazy: на десктопе скрытый слой не загружается. */}
      <div aria-hidden="true" className="absolute inset-0 sm:hidden">
        <picture className="absolute inset-0">
          <source media="(prefers-reduced-motion: reduce)" srcSet="/images/hero-mobile-poster.webp" />
          <Image src="/images/hero-mobile.webp" alt="" fill loading="lazy" sizes="100vw" unoptimized className="object-cover" />
        </picture>
        <PhotoShade />
      </div>
      {/* От 640 px — мозаика. Слева затемнение под текстом, в углах — под шапкой и подсказкой прокрутки; середина картины открыта. */}
      <MosaicIllustration active={active} artwork={HERO_MOSAIC} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 max-sm:hidden">
        <div className="absolute inset-0 bg-linear-to-r from-black via-black/70 to-transparent md:via-black/60 md:via-35% md:to-70%" />
        <CornerShade corner="top-left" />
        <CornerShade corner="top-right" />
        <CornerShade corner="bottom-right" className="h-40" />
      </div>
      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col px-page-gutter pt-36 pb-24 text-white">
        <div className="flex min-h-0 max-w-3xl flex-1 flex-col items-start justify-center">
          <SlideTitle as="h1" id="hero-title" className="[text-shadow:0_2px_12px_rgba(0,0,0,0.75)]">
            Демократичное гастробистро на каждый день
          </SlideTitle>
          <SlideLead className="text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.8)]">
            Завтраки, кофе, нескучная еда, десерты и коктейли. Честно. Модно. Доступно.
          </SlideLead>
          <ActionLink data-reveal href="/map" arrow className="mt-8">Выбрать бистро</ActionLink>
        </div>
      </div>
      <div className="pointer-events-none absolute right-page-gutter bottom-8 z-10 flex items-center gap-2 font-brand text-sm leading-none font-light text-white sm:bottom-[12dvh]">
        <span>Прокрутка</span>
        <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8" fill="none" className="shrink-0 motion-safe:animate-scroll-hint">
          <path d="m1 1 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </section>
  );
}
