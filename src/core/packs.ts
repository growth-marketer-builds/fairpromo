import type { RulePack } from './types.js';
import compiled from '../generated/packs.json';

/** Every rule pack, compiled from packs/*.yaml by scripts/build-packs.mjs. */
export const PACKS = compiled as unknown as RulePack[];

export function packIds(): string[] {
  return PACKS.map((p) => p.id);
}
