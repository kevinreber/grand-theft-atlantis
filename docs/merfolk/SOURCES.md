# Merfolk mesh sources

The adult upper bodies in `lib/merfolk.js` were adapted from [MakeHuman data at a8bc2d5](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data). The source assets are released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Credits include Manuel Bastioni, Data Collection AB, Joel Palmius, Jonas Hauquier and the MakeHuman community.

To rebuild, copy these files into a single directory, preserving the filenames.

- `3dobjs/base.obj`
- `rigs/default.mhskel` and `rigs/default_weights.mhw`
- From `targets/macrodetails/`, copy `african-female-young.target`, `african-male-young.target`, `asian-female-young.target`, `caucasian-female-young.target` and `caucasian-male-young.target`.

With NumPy and SciPy installed, run `python tools/bake_merfolk.py /path/to/directory`. The script shapes, poses and colors the upper bodies and packs the shared triangle indices and per-model vertex data. The game adds fins, hair, eyes, accessories and tails locally in `js/creatures.js`. No MakeHuman installation or network access is required at runtime.

The reef swimmers reuse the adult shapes and shared topology. The generator also stores sparse arm poses in `MER_MESH.strokes`. Every four signed 16-bit values hold a vertex index and three replacement coordinates in the same units as the original positions. The cranial shields, jaws, wings, fins and tails are built in `js/creatures.js`.

Run `python tests/reef.py` against the local server described in the README to check both detail levels, frame changes and relative tail lengths and spans. The neutral gray comparisons in `docs/reef` use the static mesh with a single Lambert material to show the geometry without pigmentation or swim motion.

The generator packs shoulder and elbow weights into two bytes per vertex in `MER_MESH.arms`. The first channel includes the whole arm and the second covers the forearm and hand. The vertex shader applies elbow flexion before shoulder rotation, including the corresponding normal rotations. Both levels of detail keep the same normalized weights. Prop hands stay fixed.

Each instanced swimmer has a stable phase offset and an alarm value that follows its existing scare timer. The facial deformation uses coordinates from before the skull reshaping. The fragment shader uses those same coordinates and the existing ocean noise texture for skin detail, so markings move with the swimmer. Run `python tests/reef.py` to check the rig, both detail levels and the reaction when a resident changes instance slots.
