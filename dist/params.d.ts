import type { ParamDef, Change } from './types.js';
/** Get a value from a nested object by dot path */
export declare function getPath(obj: Record<string, unknown>, path: string): unknown;
/** Set a value in a nested object by dot path */
export declare function setPath(obj: Record<string, unknown>, path: string, value: unknown): void;
/** Deep clone a plain object */
export declare function clone<T>(obj: T): T;
/** Mutate a single parameter randomly within its range */
export declare function mutateParam(params: Record<string, unknown>, def: ParamDef): Change[];
/** Mutate 1-3 random parameters */
export declare function mutateParams(params: Record<string, unknown>, defs: ParamDef[]): Change[];
