import type { ConfirmOptions } from '../ConfirmDialog';

export interface RunActionResult {
  ok: boolean;
  error?: string;
  csv?: string;
}

export type RunAction = (
  event: string,
  payload?: unknown,
  successMsg?: string,
) => Promise<RunActionResult>;

export type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;
