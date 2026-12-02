/**
 * Curated Lucide icon set (lucide-static, ISC). SVG sources are inlined at build time, so
 * there is no icon CDN, no sprite request and no runtime icon library.
 * To add an icon: import it here and add it to `ICONS`.
 */
import chevronDown from 'lucide-static/icons/chevron-down.svg?raw';
import chevronRight from 'lucide-static/icons/chevron-right.svg?raw';
import lock from 'lucide-static/icons/lock.svg?raw';
import menu from 'lucide-static/icons/menu.svg?raw';
import monitor from 'lucide-static/icons/monitor.svg?raw';
import moon from 'lucide-static/icons/moon.svg?raw';
import search from 'lucide-static/icons/search.svg?raw';
import shieldCheck from 'lucide-static/icons/shield-check.svg?raw';
import sun from 'lucide-static/icons/sun.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';

const ICONS = {
  'chevron-down': chevronDown,
  'chevron-right': chevronRight,
  lock,
  menu,
  monitor,
  moon,
  search,
  'shield-check': shieldCheck,
  sun,
  x,
} as const;

export type IconName = keyof typeof ICONS;

/** Returns the inner SVG markup (paths/circles) of a Lucide icon. */
export function iconInner(name: IconName): string {
  const raw = ICONS[name];
  const match = /<svg[^>]*>([\s\S]*?)<\/svg>/.exec(raw);
  if (!match || match[1] === undefined) {
    throw new Error(`Icon "${name}" is not a valid SVG.`);
  }
  return match[1].trim();
}
