export const personCardWidth = 180;
export const personCardHeight = 56;

export const familyCardWidth = 130;
export const familyCardHeight = 32;

export const siblingLevelDifference = 0.5;
export const familyLevelDifference = 0.25;
export const rowGap = 320;
export const columnGap = personCardWidth + 40;

// d3 forces settings
export const fCharge = 0;
export const fCollidePersonRadius = columnGap / 2;
export const fCollideFamilyRadius = familyCardWidth / 2;

// d3 simulation ticks
export const ticksPerSim = 50;

// view
export const paletteZoom = 1.2;
export const panThreshold = 4;
export const minZoom = 0.1;
export const maxZoom = 3;
export const zoomStep = 1.2
export const zoomTransitionMs = 300;
