/**
 * Satellites with a model to go in and see, by catalogue number, and the page each came from. Apart
 * from scene/closeModels.ts so that the page can list them without waiting for Three.js.
 */
export const models: Record<number, { file: string; source: string; sunlit?: string }> = {
  25544: { file: "models/station.glb", source: "https://github.com/nasa/NASA-3D-Resources" },
  20580: { file: "models/hubble.glb", source: "https://science.nasa.gov/mission/hubble/" },
  25867: {
    file: "models/chandra.glb",
    source: "https://github.com/nasa/NASA-3D-Resources",
    sunlit: "It’s lit from where the Sun really is",
  },
};
