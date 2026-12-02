import ActionButton from "@/components/ui/ActionButton";
import MovingBackground from "@/components/ui/MovingBackground";
import PhotoShade from "@/components/ui/PhotoShade";
import { SlideLead, SlideTitle } from "@/components/ui/SlideText";

// Фото кухни — бывший фон первого слайда (с анимированной версией для мобильных).
export default function Partners({ onContact }: { onContact: () => void }) {
  return (
    <div className="relative isolate flex h-full flex-col bg-black">
      <MovingBackground src="/images/hero-kitchen.webp" mobileAnimation="/images/hero-mobile.webp" mobilePoster="/images/hero-mobile-poster.webp" />
      <PhotoShade />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center px-page-gutter pt-36 pb-24 max-sm:pt-40">
        <div className="max-w-xl">
          <SlideTitle>Идеи для совместных проектов</SlideTitle>
          <SlideLead>Расскажите нам о вашей идее и возможностях сотрудничества.</SlideLead>
          <div data-reveal className="mt-8"><ActionButton type="button" onClick={onContact} arrow>Заполнить форму</ActionButton></div>
        </div>
      </div>
    </div>
  );
}
