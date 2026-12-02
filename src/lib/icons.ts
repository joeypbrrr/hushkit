/**
 * Curated Lucide icon set (lucide-static, ISC). SVG sources are inlined at build time, so
 * there is no icon CDN, no sprite request and no runtime icon library.
 * To add an icon: import it here and add it to `ICONS`.
 */
import arrowDown from 'lucide-static/icons/arrow-down.svg?raw';
import arrowRight from 'lucide-static/icons/arrow-right.svg?raw';
import arrowUp from 'lucide-static/icons/arrow-up.svg?raw';
import braces from 'lucide-static/icons/braces.svg?raw';
import check from 'lucide-static/icons/check.svg?raw';
import chevronDown from 'lucide-static/icons/chevron-down.svg?raw';
import chevronRight from 'lucide-static/icons/chevron-right.svg?raw';
import chevronUp from 'lucide-static/icons/chevron-up.svg?raw';
import circleAlert from 'lucide-static/icons/circle-alert.svg?raw';
import circleCheck from 'lucide-static/icons/circle-check.svg?raw';
import circleX from 'lucide-static/icons/circle-x.svg?raw';
import copy from 'lucide-static/icons/copy.svg?raw';
import download from 'lucide-static/icons/download.svg?raw';
import file from 'lucide-static/icons/file.svg?raw';
import fileText from 'lucide-static/icons/file-text.svg?raw';
import files from 'lucide-static/icons/files.svg?raw';
import gripVertical from 'lucide-static/icons/grip-vertical.svg?raw';
import image from 'lucide-static/icons/image.svg?raw';
import info from 'lucide-static/icons/info.svg?raw';
import loaderCircle from 'lucide-static/icons/loader-circle.svg?raw';
import lock from 'lucide-static/icons/lock.svg?raw';
import menu from 'lucide-static/icons/menu.svg?raw';
import monitor from 'lucide-static/icons/monitor.svg?raw';
import moon from 'lucide-static/icons/moon.svg?raw';
import rotateCcw from 'lucide-static/icons/rotate-ccw.svg?raw';
import search from 'lucide-static/icons/search.svg?raw';
import shieldCheck from 'lucide-static/icons/shield-check.svg?raw';
import sun from 'lucide-static/icons/sun.svg?raw';
import trash2 from 'lucide-static/icons/trash-2.svg?raw';
import triangleAlert from 'lucide-static/icons/triangle-alert.svg?raw';
import upload from 'lucide-static/icons/upload.svg?raw';
import wrench from 'lucide-static/icons/wrench.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';

const ICONS = {
  'arrow-down': arrowDown,
  'arrow-right': arrowRight,
  'arrow-up': arrowUp,
  'braces': braces,
  'check': check,
  'chevron-down': chevronDown,
  'chevron-right': chevronRight,
  'chevron-up': chevronUp,
  'circle-alert': circleAlert,
  'circle-check': circleCheck,
  'circle-x': circleX,
  'copy': copy,
  'download': download,
  'file': file,
  'file-text': fileText,
  'files': files,
  'grip-vertical': gripVertical,
  'image': image,
  'info': info,
  'loader-circle': loaderCircle,
  'lock': lock,
  'menu': menu,
  'monitor': monitor,
  'moon': moon,
  'rotate-ccw': rotateCcw,
  'search': search,
  'shield-check': shieldCheck,
  'sun': sun,
  'trash-2': trash2,
  'triangle-alert': triangleAlert,
  'upload': upload,
  'wrench': wrench,
  'x': x,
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
