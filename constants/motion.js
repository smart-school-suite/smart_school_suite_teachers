// Motion for screens and sheets: quick enough to never wait for. Nothing
// here, or built with it, may take longer than 150 ms.

/** Screens and things that move or fade, in ms. */
export const MOTION = 150;
/** Small changes under the finger: a ticked period, a pressed button. */
export const MOTION_FAST = 100;

// Bottom sheets only take a spring. This one never bounces and has settled
// (within a pixel, from a full screen away) in under 150 ms.
const spring = {
  stiffness: 4900,
  damping: 140,
  mass: 1,
  overshootClamping: true,
  restDisplacementThreshold: 1,
  restSpeedThreshold: 50,
};

/** <ActionSheet {...SHEET_MOTION}> */
export const SHEET_MOTION = { openAnimationConfig: spring, closeAnimationConfig: spring };

/** Options for a stack screen. Android's own fade takes 150 ms too. */
export const SCREEN_MOTION = { animation: "fade", animationDuration: MOTION };
