import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// Красная кнопка-действие: одинаковый вид у <button> и у ссылки.
const actionClassName = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-4 bg-brand-red px-6 py-3 font-brand text-xl leading-none font-light text-white transition-colors hover:bg-brand-red/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none";

function ActionContent({ children, arrow }: { children: ReactNode; arrow: boolean }) {
  return <>
    <span className="[text-box:trim-both_cap_alphabetic]">{children}</span>
    {arrow && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0"><path d="M3 13 13 3M3 3h10v10" stroke="currentColor" strokeWidth="1.2" /></svg>}
  </>;
}

export default function ActionButton({ children, arrow = false, className = "", ...props }: ComponentProps<"button"> & { children: ReactNode; arrow?: boolean }) {
  return <button {...props} className={`${actionClassName} ${className}`}><ActionContent arrow={arrow}>{children}</ActionContent></button>;
}

export function ActionLink({ children, arrow = false, className = "", ...props }: ComponentProps<typeof Link> & { children: ReactNode; arrow?: boolean }) {
  return <Link {...props} className={`${actionClassName} ${className}`}><ActionContent arrow={arrow}>{children}</ActionContent></Link>;
}
