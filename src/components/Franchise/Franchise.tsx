import ArrowLink from "@/components/ArrowLink/ArrowLink";
import PhotoShade from "@/components/ui/PhotoShade";
import MovingBackground from "@/components/ui/MovingBackground";
import ActionButton from "@/components/ui/ActionButton";
import { SlideLead, SlideTitle } from "@/components/ui/SlideText";

export default function Franchise({ onDetails, onContact }: { onDetails: () => void; onContact: () => void }) {
  return (
    <div className="relative isolate flex h-full flex-col bg-black">
      <MovingBackground src="/images/slides/franchise.webp" position="60% center" />
      <PhotoShade />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center px-page-gutter pt-36 pb-24 max-sm:pt-40">
        <div className="max-w-xl">
          <SlideTitle>Техникум<br />в вашем городе</SlideTitle>
          <SlideLead>Откройте «Техникум» в своём городе. Городское гастробистро White Rabbit Family: завтраки, кофе, нескучная еда, десерты и коктейли на каждый день.</SlideLead>
          <div data-reveal className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
            <ActionButton type="button" onClick={onContact} arrow>Обсудить франшизу</ActionButton>
            <ArrowLink onClick={onDetails}>О франшизе White Rabbit Family</ArrowLink>
          </div>
        </div>
      </div>
    </div>
  );
}
