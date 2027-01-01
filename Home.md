---
type: home
created: 2026-11-06
updated: 2026-11-06
tags:
  - vault/home
---

# Lumerian Library

Research wiki for comparing symbols and concepts across sources. Gaskell’s dictionary is the first imported reference lens — not an authority.

## Start here

- [[Reference/Gaskell/Start Here|Gaskell — Start Here]] (A–Z entries, indices, review state)
- [[Reference/Gaskell/Context/Gaskell Dictionary Hub|Gaskell Dictionary Hub]] (Stage-1 sample guide)
- [[Reference/Gaskell/Context/00 Overview|Gaskell Overview]]
- [[Books/King James Bible (Project Gutenberg 10)/Start Here|King James Bible — Start Here]] (Project Gutenberg #10)
- [[Books/The Secret Teachings of All Ages (Manly P. Hall)/Start Here|Hall, Secret Teachings of All Ages — Start Here]]
- [[Books/The Witness of the Stars (E. W. Bullinger)/Start Here|Bullinger, The Witness of the Stars — Start Here]]
- [[Books/Isis Unveiled (H. P. Blavatsky)/Start Here|Blavatsky, Isis Unveiled — Start Here]]
- [[Books/README#Hermetics course sources|Hermetics course sources]] (fourteen Project Gutenberg books, five of them Egyptian)
- [[Studies/Bible–Gaskell Cross References/Start Here|Bible–Gaskell Cross References]]
- [[Symbols & Concepts/README|Symbols & Concepts]] (first shared research hubs)
- [[Studies/Concept Hub Candidates - 2026-11-12|Concept hub candidates]] (ranked proposals, not yet built)
- [[Studies/Linking Pass - 2026-11-06|Linking pass — 6 November 2026]]
- [[Studies/Linking Pass 2 - 2026-11-06|Linking pass 2 — reliability]]
- [[Studies/Gaskell Page-Image Checks - 2026-11-06|Gaskell page-image checks]]
- [[Studies/Linking Pass 3 - 2026-11-06|Linking pass 3 — connections]]

## Library areas

- [[Books/README|Books]] — installed source books (Gaskell lives under Reference)
- [[Symbols & Concepts/README|Symbols & Concepts]]
- [[Studies/README|Studies]]
- [[Inbox/README|Inbox]]
- [[Templates/Concept|Templates]] (Concept / Source / Study)
- [[Supporting Material/Gaskell/Source Text/Source Text Hub|Gaskell source text (OCR pages)]]
- [[Supporting Material/Gaskell/Images/Images Hub|Gaskell images]]
- [[Supporting Material/Gaskell/Reports/Reports Hub|Gaskell reports]]

## Notes

- Root `Welcome.md` is the Obsidian default welcome; this `Home` note is the vault navigation root.
- The Stage-1 `Gaskell's/` duplicate was moved out of the vault on 12 November 2026. Gaskell lives in `Reference/Gaskell/` and `Supporting Material/Gaskell/`.
- Gaskell See-references were linked by script on 12 November 2026. Rows marked *resolved* have one matched headword; *related* and *candidates* rows are near matches; about 9,800 remain unresolved plain text.
- The KJV folder is `Books/King James Bible (Project Gutenberg 10)` — renamed on 12 November 2026 to drop the `#`, which Obsidian reads as a heading marker. The old `%2310` link encoding and its empty stub folder are gone; older study notes that mention them describe the vault before that date.

## Generated layers

- **Cited by** sections at the foot of Bible chapters and Gaskell entries are written by `_lumerian_build_logs/build_backlinks.py`. Re-run it after adding links; do not edit those sections by hand.
- **Lookup export** (`lumerian.sqlite`, `lumerian.json`) lives beside the vault in `_lumerian_export/`, built by `_lumerian_build_logs/build_export.py`. Its README lists the tables.
- **Scripture bridges** for the other books, one note per printed chapter-and-verse reference, built by `_lumerian_build_logs/build_scripture_bridges.py`: [[Books/The Witness of the Stars (E. W. Bullinger)/Indices/Scripture Bridges Index|Bullinger]] · [[Books/Isis Unveiled (H. P. Blavatsky)/Indices/Scripture Bridges Index|Blavatsky]] · [[Books/The Secret Teachings of All Ages (Manly P. Hall)/Indices/Scripture Bridges Index|Hall]].
- **See-reference links** in Gaskell entries: [[Supporting Material/Gaskell/Reports/See-Reference Linking - 2026-11-12|linking report]].

## How to read evidence

| Layer | What it means |
|---|---|
| Page-image check | A listed Gaskell opening or printed scripture locator was read on the 1960 scan PDF. Only the pages in the check note, not the whole dictionary. |
| Installed source text | The KJV (Project Gutenberg #10, born-digital), Hall chapter text, Bullinger, The Witness of the Stars, and Blavatsky, *Isis Unveiled* (front matter read; numbered chapters extracted, not yet read), already in `Books/` |
| Unreviewed OCR | Almost all Gaskell entries remain `machine-extracted-unreviewed` |
| Explicit citation | Parser-validated `Bridges/` notes, or locators now marked `image_validated_print_locator` |
| Citation overlay | Damaged OCR locator recorded separately; original string kept |
| Keyword suggestion | Shared vocabulary only — not corroboration |
| Editorial comparison | A researcher juxtaposition (for example Hall beside Gaskell). Not mutual citation |

Wikilinks into the KJV tree use the plain folder name `King James Bible (Project Gutenberg 10)`. Verse links should use `#^kjv-…` block IDs.
