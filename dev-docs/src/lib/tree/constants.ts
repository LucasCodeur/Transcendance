export const personCardWidth = 350;
export const personCardHeight = 65;

export const familyCardWidth = 320;
export const familyCardHeight = 55;

export const siblingLevelDifference = 0.5;
export const familyLevelDifference = 0.25;

export const rowGap = 320;
export const cardGap = 40;
export const columnGap = personCardWidth + cardGap;
export const familyGap = columnGap / 2;

export const seedSweeps = 12;

export const ticksPerSim = 0;

export const animationStrength = 0.05;
export const animationVelocityDecay = 0.3;
export const animationMaxTicks = 300;
export const animationStagger = 6;
export const animationExitStrength = 0.12;
export const animationExitStagger = 3;
export const animationExitDistance = 15;
export const simAlpha = 0.1;
export const parentLinkStrength = 0.6;
export const childLinkStrength = 0.15;

export const paletteZoom = 1.2;
export const paletteThickness = 80;
export const paletteMinRadius = 120;
export const paletteBlur = 6;
export const panThreshold = 4;
export const minZoom = 0.1;
export const maxZoom = 3;
export const zoomStep = 1.2;
export const zoomTransitionMs = 300;

export const baseScale = 0.9;

export const depthLevels = [
	{ minZoom: 0.9, depth: 1 },
	{ minZoom: 0.8, depth: 2 },
	{ minZoom: 0.7, depth: 3 },
	{ minZoom: 0.6, depth: 4 },
	{ minZoom: 0.5, depth: 6 },
	{ minZoom: 0.4, depth: 7 },
	{ minZoom: 0.3, depth: 8 },
	{ minZoom: 0.2, depth: 9 },
	{ minZoom: 0.1, depth: 10 },
	{ minZoom: 0, depth: 11 }
];
