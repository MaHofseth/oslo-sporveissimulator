/** Spots inside all the houses of the map that the districts (src/world/areas/districts/) take the place of, for the tests that count such houses near them. */
const plans = import.meta.glob<{ OWN: readonly (readonly [number, number])[] }>('../src/world/areas/districts/*/plan.ts', { eager: true });
export const DISTRICT_OWN = Object.values(plans).flatMap((p) => p.OWN);
