/** Configuration for an autotune project */
export interface AutotuneConfig {
    /** Display name for this project */
    name: string;
    /** File containing tunable parameters (JSON) */
    params: string;
    /** Command to run the evaluation (receives params file as $PARAMS) */
    eval: string;
    /** Command or jq-like path to extract the metric from eval output */
    metric: string;
    /** Whether higher metric is better (true) or lower is better (false) */
    higherIsBetter: boolean;
    /** Maximum iterations to run */
    maxIterations: number;
    /** Mutation strategy */
    strategy: 'random' | 'hill-climb' | 'grid';
    /** Parameter definitions with ranges */
    paramDefs: ParamDef[];
}
/** Definition of a tunable parameter */
export interface ParamDef {
    /** JSON path to the parameter (dot notation) */
    path: string;
    /** Parameter type */
    type: 'number' | 'weight-group';
    /** Minimum value (for numbers) */
    min?: number;
    /** Maximum value (for numbers) */
    max?: number;
    /** Step size for mutations */
    step?: number;
    /** Members of weight group (must sum to 1.0) */
    members?: string[];
}
/** Result of a single iteration */
export interface IterationResult {
    iteration: number;
    timestamp: string;
    metric: number;
    bestMetric: number;
    improved: boolean;
    changes: Change[];
    params: Record<string, unknown>;
}
/** A single parameter change */
export interface Change {
    path: string;
    from: unknown;
    to: unknown;
}
/** Summary of an autotune run */
export interface RunSummary {
    project: string;
    iterations: number;
    startMetric: number;
    endMetric: number;
    bestMetric: number;
    bestIteration: number;
    improvements: number;
    duration: number;
}
