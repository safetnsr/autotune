import type { AutotuneConfig, RunSummary } from './types.js';
/** Run the autotune loop */
export declare function run(config: AutotuneConfig, cwd: string): RunSummary;
