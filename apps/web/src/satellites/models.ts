/**
 * Satellites with a model to go in and see, by catalogue number, and the page each came from. Apart
 * from scene/closeModels.ts so that the page can list them without waiting for Three.js.
 */
const LIT = "It’s lit from where the Sun really is";

export const models: Record<number, { file: string; source: string; sunlit?: string }> = {
  25544: { file: "models/station.glb", source: "https://github.com/nasa/NASA-3D-Resources" },
  20580: { file: "models/hubble.glb", source: "https://science.nasa.gov/mission/hubble/" },
  25867: {
    file: "models/chandra.glb",
    source: "https://github.com/nasa/NASA-3D-Resources",
    sunlit: LIT,
  },
  ...Object.fromEntries(
    (
      [
        [27424, "aqua"],
        [28376, "aura"],
        [33053, "fermi"],
        [43613, "icesat-2"],
        [46984, "sentinel-6"],
        [39084, "landsat-8"],
        // Built the same as Landsat 8.
        [49260, "landsat-8"],
        [40059, "oco-2"],
        [37849, "suomi-npp"],
        [29479, "hinode"],
        [36395, "sdo"],
      ] as const
    ).map(([noradId, name]) => [
      noradId,
      // Their solar panels stay still here, even the ones that turn.
      {
        file: `models/${name}.glb`,
        source: "https://github.com/nasa/NASA-3D-Resources",
        sunlit: LIT,
      },
    ]),
  ),
};
