# How the pictures are made

Blender scripts (Python, `pip install bpy numpy pillow scikit-image`). They run from a scratch folder, `/tmp/b3d`, so copy this folder there first.

1. Unpack MakeHuman's CC0 base mesh and the `makehuman-data` package (hair, clothes, eyes) where `mh.py` and `girl.py` expect them, then run `texprep.py`.
2. `batch.sh o-long-dive-idle` renders one picture of one girl and its colour mask. `jobs.txt` lists them all: who (o is her, y is her sister), hair, outfit, pose.
3. `sea.py`, `space2.py`, `earth.py`, `animals.py`, `nature.py`, `history.py` and `money.py` render the world scenes, one per growth stage and one tall (`scenes.sh` runs them). `land.py` holds what the land scenes share, and `plume.py` paints the volcano's ash.
4. `runprops.py` renders creatures and objects from `props.py` and `props2.py`.
5. `pack.py`, then `packpics.py`, shrink everything into `art/` and rewrite `js/pictures.js`.

The girls are always modelled in full clothing: only the head and hands come from the base mesh.
