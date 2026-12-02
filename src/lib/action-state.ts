import type { ActionBarState } from './types';

export type ActionName = 'primary' | 'secondary' | 'reset' | 'abort';

export interface ActionAttrs {
  readonly hidden: boolean;
  /** Rendered as aria-disabled (stays focusable, click is swallowed by ui.ts). */
  readonly disabled: boolean;
  readonly busy: boolean;
}

/** Single source of truth for how each ActionBar button looks in each state (used by SSR + runtime). */
export function actionAttrs(state: ActionBarState): Record<ActionName, ActionAttrs> {
  switch (state) {
    case 'running':
      return {
        primary: { hidden: false, disabled: true, busy: true },
        secondary: { hidden: false, disabled: true, busy: false },
        reset: { hidden: false, disabled: true, busy: false },
        abort: { hidden: false, disabled: false, busy: false },
      };
    case 'disabled':
      return {
        primary: { hidden: false, disabled: true, busy: false },
        secondary: { hidden: false, disabled: true, busy: false },
        reset: { hidden: false, disabled: true, busy: false },
        abort: { hidden: true, disabled: false, busy: false },
      };
    case 'idle':
      return {
        primary: { hidden: false, disabled: false, busy: false },
        secondary: { hidden: false, disabled: false, busy: false },
        reset: { hidden: false, disabled: false, busy: false },
        abort: { hidden: true, disabled: false, busy: false },
      };
  }
}
