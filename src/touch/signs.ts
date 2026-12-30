/** The signs on the buttons of the touch screen, drawn like those on the wheel of things for the hand (src/hands/wheel.ts). */
import { WAVE_SIGN } from '../hands/wheel';

const SIGNS = {
  open: '<path d="M16 5v22M5 5h22v22H5zM12.500 12.500 9 16l3.500 3.500M19.500 12.500 23 16l-3.500 3.500"/>',
  close: '<path d="M16 5v22M5 5h22v22H5zM9 12.500 12.500 16 9 19.500M23 12.500 19.500 16l3.500 3.500"/>',
  ends: '<path d="M8 20.500h16.500M8 20.500l4-4M8 20.500l4 4M24 11.500H7.500M24 11.500l-4-4M24 11.500l-4 4"/>',
  seat: '<circle cx="12" cy="6.500" r="2.800"/><path d="M12 12v8M12 14.500l5 2.500M12 20l-3.500 7M12 20l4 7M20.500 10.500h6.500M24 7.500l3 3-3 3"/>',
  bell: '<path d="M7 22.500h18c-2.200-2-2.800-4-2.800-8.500a6.200 6.200 0 0 0-12.400 0c0 4.500-.6 6.500-2.800 8.500zM16 7.800V5M13.500 25.500a2.600 2.600 0 0 0 5 0"/>',
  more: '<path d="M6 10h20M6 16h20M6 22h20"/>',
  shut: '<path d="M9 9l14 14M23 9 9 23"/>',
  boost: '<path d="M8 15.500l8-8 8 8M8 23.500l8-8 8 8"/>',
  superbrake: '<path d="M8 6.500l8 8 8-8M8 14.500l8 8 8-8M7 26.500h18"/>',
  camera: '<path d="M5 10h5l2-3h8l2 3h5v15H5z"/><circle cx="16" cy="17" r="4.500"/>',
  wave: WAVE_SIGN,
  things: '<path d="M8 12h16v14H8zM12 12V9.500a4 4 0 0 1 8 0V12M12 18.500h8M16 17v3"/>',
  travel: '<path d="M16 27.500c-5-6-8-9.500-8-14a8 8 0 0 1 16 0c0 4.500-3 8-8 14z"/><circle cx="16" cy="13.500" r="2.800"/>',
  fetch: '<path d="M4.500 21v-5l3-1 3-5h10l4 5 3 1v5zM4.500 21h23M7.500 15h17"/><circle cx="10" cy="22" r="2.500"/><circle cx="22" cy="22" r="2.500"/>',
  off: '<path d="M6 27 11 5M15 27l1-9M24 27l-1-4M8 18h7M7 23h8M17 14c2-5 5-6 9-6M22.500 4.500 26 8l-3.500 3.500"/>',
  doors: '<path d="M16 5v22M7 5h18v22H7zM13 15v3M19 15v3"/>',
  sides: '<path d="M10 9 5 16l5 7M22 9l5 7-5 7M16 6v20"/>',
};
export type Sign = keyof typeof SIGNS;
export const sign = (id: Sign): string => `<svg viewBox="0 0 32 32" aria-hidden="true">${SIGNS[id]}</svg>`;
