Pipeline that builds ../../../carmodel_w17.js (Mercedes variant) from the Mercedes-AMG W17 glTF model (2026-mercedes-w17.zip, not included) and the common model (carmodel.js).
Order: w17_vox.py (voxelise the W17 at 2.5 cm, scale 0.985, 83x213x48) -> build_ember.py (swap front/rear wing zones of the common grid with W17 voxels, mirror, trim back to 98,942 solid cubes)
       -> w17_color.py (sample the W17 textures per surface point, with logos/decals as an alpha overlay) -> bake_colors.py (colour of every surface cube, outermost layer) -> pal_encode.py (28-colour palette + RLE) -> carmodel_w17.js.
Paths are hardcoded to /home/claude/work/w17 (inputs under src/, work files under out/): edit them at the top of each script. carmodel_io.py reads/writes the carmodel.js RLE format.
