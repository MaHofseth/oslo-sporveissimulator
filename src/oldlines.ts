/**
 * The historical tracks: a map of its own (public/old, made by tools/build-map.mjs --old), with Oslo's closed tram tracks laid beside today's and a
 * few of the lines that used them. A line of that map has its year in its id, "7/1957", as there may be a 7 today as well.
 */
/** The number of a line as its signs show it. */
export const numberOf = (line: string): string => line.split('/')[0];
/** The year an old line is shown as it ran in; nothing for one of today's. */
export const yearOf = (line: string): string | undefined => line.split('/')[1];
