/**
 * Shared class strings.
 * `chunky`: a pill that sits on a solid ledge and presses down into it.
 * Set the ledge colour with --chunk (defaults to a dark mandarin).
 */
export const chunky =
  "rounded-full [--chunk:#b65d06] shadow-[0_4px_0_0_var(--chunk)] transition-[transform,box-shadow,background-color,filter] duration-150 hover:-translate-y-px hover:shadow-[0_5px_0_0_var(--chunk)] active:translate-y-1 active:shadow-[0_0_0_0_var(--chunk)] disabled:translate-y-0 disabled:shadow-none";

/** Extruded "3D" lettering: stacked shadows in a darker shade of the letter accent. */
export const extrude = [
  ...Array.from({ length: 7 }, (_, i) => `0 ${i + 1}px 0 color-mix(in oklab, var(--lt-accent) ${70 - i * 6}%, black)`),
  "0 14px 24px rgb(0 0 0 / 0.45)",
].join(", ");
