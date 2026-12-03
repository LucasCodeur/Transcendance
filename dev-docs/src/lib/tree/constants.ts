export const personCardWidth = 180;
export const personCardHeight = 56;

export const siblingLevelDifference = 0.5;
export const familyLevelDifference = 0.25;
export const rowGap = 260;
export const columnGap = personCardWidth + 40;

// d3 forces settings
export const fCharge = -100;
export const fCollidePersonRadius = columnGap / 2;
export const fCollideFamilyRadius = 30;

// d3 simulation ticks
export const ticksPerSim = 300;

// view
export const panThreshold = 4;
export const minZoom = 0.1;
export const maxZoom = 3;
export const zoomStep = 1.2
export const zoomTransitionMs = 300;
