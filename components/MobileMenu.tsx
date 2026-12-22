"use client";

import { useRef } from "react";
import { site, telHref } from "@/lib/site";

/** Menú de celular. Lo abre cualquier botón con popoverTarget="menu"; el navegador lo cierra al tocar afuera. */
export function MobileMenu({ links }: { links: string[][] }) {
  const panel = useRef<HTMLDivElement>(null);
  const hide = () => panel.current?.hidePopover();

  return (
    <div ref={panel} id="menu" className="mob-menu" popover="auto">
      <nav aria-label="Menú">
        <ul>
          {links.map(([label, href]) => (
            <li key={href}>
              <a href={href} onClick={hide}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <a className="mob-tel" href={telHref}>
        Llamar al {site.phone}
      </a>
    </div>
  );
}
