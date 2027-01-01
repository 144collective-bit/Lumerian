# Hall of Seven Principles: test room

A throwaway test, kept apart from the live app. Nothing in the app links to it or loads it.

- `site/`: the room itself. Serve the folder and open `index.html`. About 8 MB.
- `source/`: how it was made. `thoth2.py` sculpts Thoth, `bake.py` works out the light in the stone (about 45 minutes), `pack.py` makes the web files, `e2e.cjs` runs the checks. They expect the textures and helper files that `../source/` makes.

The hieroglyphs are real signs arranged for looks. They do not spell a text. Stone photos are from Poly Haven (CC0). The 3D library is three.js (MIT).

Not tested on a real phone by the builder.
