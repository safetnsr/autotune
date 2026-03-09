import type { ParamDef, Change } from './types.js';

/** Get a value from a nested object by dot path */
export function getPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((o: any, k) => o?.[k], obj);
}

/** Set a value in a nested object by dot path */
export function setPath(obj: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split('.');
  let current: any = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!(keys[i] in current)) current[keys[i]] = {};
    current = current[keys[i]];
  }
  current[keys[keys.length - 1]] = value;
}

/** Deep clone a plain object */
export function clone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/** Mutate a single parameter randomly within its range */
export function mutateParam(
  params: Record<string, unknown>,
  def: ParamDef,
): Change[] {
  const changes: Change[] = [];

  if (def.type === 'number') {
    const current = getPath(params, def.path) as number;
    const step = def.step ?? 1;
    const min = def.min ?? 0;
    const max = def.max ?? 100;

    // Random direction: up or down by 1-3 steps
    const direction = Math.random() > 0.5 ? 1 : -1;
    const magnitude = Math.ceil(Math.random() * 3);
    let newVal = current + direction * step * magnitude;
    newVal = Math.max(min, Math.min(max, newVal));
    newVal = Math.round(newVal * 1000) / 1000; // avoid floating point noise

    if (newVal !== current) {
      setPath(params, def.path, newVal);
      changes.push({ path: def.path, from: current, to: newVal });
    }
  }

  if (def.type === 'weight-group' && def.members) {
    // Pick two random members and shift weight between them
    const members = def.members;
    const i = Math.floor(Math.random() * members.length);
    let j = Math.floor(Math.random() * (members.length - 1));
    if (j >= i) j++;

    const step = def.step ?? 0.05;
    const valI = getPath(params, members[i]) as number;
    const valJ = getPath(params, members[j]) as number;

    const shift = step * (Math.random() > 0.5 ? 1 : -1);
    const newI = Math.max(0.01, Math.min(0.95, valI + shift));
    const newJ = Math.max(0.01, Math.min(0.95, valJ - shift));

    // Normalize all members to sum to 1.0
    const total = members.reduce((s, m) => {
      if (m === members[i]) return s + newI;
      if (m === members[j]) return s + newJ;
      return s + (getPath(params, m) as number);
    }, 0);

    for (const m of members) {
      let v = m === members[i] ? newI : m === members[j] ? newJ : getPath(params, m) as number;
      v = Math.round((v / total) * 1000) / 1000;
      const old = getPath(params, m) as number;
      if (v !== old) {
        setPath(params, m, v);
        changes.push({ path: m, from: old, to: v });
      }
    }
  }

  return changes;
}

/** Mutate 1-3 random parameters */
export function mutateParams(
  params: Record<string, unknown>,
  defs: ParamDef[],
): Change[] {
  const numMutations = Math.min(defs.length, Math.ceil(Math.random() * 3));
  const shuffled = [...defs].sort(() => Math.random() - 0.5);
  const changes: Change[] = [];

  for (let i = 0; i < numMutations; i++) {
    changes.push(...mutateParam(params, shuffled[i]));
  }

  return changes;
}
