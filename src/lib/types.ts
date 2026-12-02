import type { IconName } from './icons';

/** A category index page (e.g. "Images", "Documents"). Phase 5 builds these from tool metas. */
export interface CategoryMeta {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
}

/** Mirror of the per-tool `meta.ts` contract (single source of truth per tool). */
export interface ToolMeta {
  readonly slug: string;
  readonly title: string;
  readonly category: string;
  readonly description: string;
  readonly keywords: readonly string[];
  /** MIME types, wildcards ("image/*") or extensions (".json"). Empty = text-only tool. */
  readonly accepts: readonly string[];
  /** True when the tool outputs a new file derived from the input (shows "keep your original"). */
  readonly destructive: boolean;
  /** True when heavy work runs in a Web Worker. */
  readonly worker: boolean;
  readonly icon?: IconName;
}

export interface SearchItem {
  readonly title: string;
  readonly href: string;
  readonly description: string;
  readonly category: string;
  readonly keywords?: readonly string[];
}

export interface FaqEntry {
  readonly question: string;
  readonly answer: string;
}

export interface BreadcrumbEntry {
  readonly label: string;
  /** Omit on the current page (last item). */
  readonly href?: string;
}

export type CalloutKind = 'info' | 'warn' | 'danger' | 'success';
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ActionBarState = 'idle' | 'running' | 'disabled';
