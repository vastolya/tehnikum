// Мягкое затемнение угла под элементами шапки или подписями, без затемнения всей ширины кадра.
const corners = {
  "top-left": "top-0 left-0 w-[min(32rem,70%)] bg-[radial-gradient(ellipse_at_0%_0%,rgb(0_0_0/0.75),transparent_70%)]",
  "top-right": "top-0 right-0 w-[min(36rem,70%)] bg-[radial-gradient(ellipse_at_100%_0%,rgb(0_0_0/0.75),transparent_70%)]",
  "bottom-right": "right-0 bottom-0 w-[min(24rem,60%)] bg-[radial-gradient(ellipse_at_100%_100%,rgb(0_0_0/0.6),transparent_70%)]",
} as const;

export default function CornerShade({ corner, className = "h-56" }: { corner: keyof typeof corners; className?: string }) {
  return <div aria-hidden="true" className={`pointer-events-none absolute ${corners[corner]} ${className}`} />;
}
