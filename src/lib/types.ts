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

/** Everything a tool declares in `src/tools/<slug>/meta.ts` (the registry's single source of truth). */
export interface ToolDefinition extends ToolMeta {
  /** Exactly 3 entries (checked by the Tool layout and the registry test). */
  readonly faqs: readonly FaqEntry[];
  /** Slugs of up to 4 related tools. */
  readonly related: readonly string[];
  /** Short label for the home page quick actions ("Compress images"). */
  readonly quickLabel?: string;
  /** Display order inside its category (lower first). */
  readonly order: number;
}
