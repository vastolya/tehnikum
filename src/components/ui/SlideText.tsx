import type { ComponentProps } from "react";

// Заголовок слайда: акцидентный шрифт, размер зависит и от ширины, и от высоты экрана.
export function SlideTitle({ as: Tag = "h2", className = "", ...props }: ComponentProps<"h2"> & { as?: "h1" | "h2" }) {
  return <Tag data-reveal {...props} className={`text-balance font-brand text-[clamp(1.875rem,min(4vw,6dvh),3.5rem)] leading-[1.2] font-light ${className}`} />;
}

// Подзаголовок слайда моноширинным текстовым шрифтом.
export function SlideLead({ className = "", ...props }: ComponentProps<"p">) {
  return <p data-reveal {...props} className={`mt-6 max-w-md font-brand-mono text-sm leading-[1.75] text-white/90 sm:text-base ${className}`} />;
}
