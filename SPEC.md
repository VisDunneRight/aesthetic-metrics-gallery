# Gallery Update Spec

Updates the gallery for the new dataset (SVG layouts, solo/linear/hybrid/sequential combos) and makes some UI improvements.

## Data (read-only)

`static/data.json` is generated outside this repo. Fix data problems by regenerating it, not by changing it here.

```ts
type Entry = {
  src: string;          // "images/<dir>/<graph>.svg" or "images/incomplete.png"
  nodes: number;
  exp: string;          // "Crossings", "EdgeLength", ..., "Crossings + EdgeLength", ...
  alt: string;          // graph name, e.g. "rl.graph4129"
  combo: "Solo" | "Linear Combination" | "Hybrid Combination" | "Sequential Combination";
  postprocess: boolean; // edge-length postprocessing ("+eb" folders)
};
```

- All referenced images are assumed to exist (Hybrid, Sequential and postprocessed Crossings/EdgeLength are still being added).
- `images/incomplete.png` means "did not complete within 10 minutes" and is shown as text.
- Combo names live in one constant (`COMBOS`).

## Rendering

- Plain `<img src>` with `loading="lazy"`. The SVGs set width/height/viewBox, so no inlining is needed.
- `onerror` fallback shows "Image not available".
- Each card holds both postprocess variants stacked in one grid cell, and the toggle only flips visibility. Cards are keyed without `postprocess`, so toggling doesn't rebuild the DOM, and both images lazy-load together.
- `html { scrollbar-gutter: stable }` keeps the fixed navbar from shifting when page height changes.

## Filter panel

### Postprocess toggle
- Labeled **"Postprocess Edge Length"** and filters on `postprocess`.

### Choose Graph dropdown
- Button text: **"Choose Graph"**. Multi-select, searchable, with a **"Show all"** checkbox.
- The list is built from the data: unique `alt` values, sorted by `nodes` ascending (then name), each labeled `name (N=…)`.

### Min nodes slider
- Shown only while every graph is checked. Range: min to max `nodes` in the data, step 5, default 30.

### Experiments (two sections)
1. **Solo**: Crossings, EdgeLength, CrossingAngle, CrossingFairness, LengthFairness, HorizontalSymmetry, VerticalSymmetry, RotationSymmetry, EdgeBends, MinMaxCrossings, Planarization.
2. **Combined with Crossings**: `Crossings + X` for each X above except Crossings, plus a **combo type dropdown** (Linear / Hybrid / Sequential / All). The dropdown defaults to Hybrid and is disabled when nothing in this section is checked.

- Each section has one toggle button: "Deselect all" if every item in the section is checked, otherwise "Select all".
- Each metric has an info popover (placeholder text to be edited). Each section has an explanatory popover (Linear vs Hybrid vs Sequential).

### Defaults
- Checked: Crossings (Solo), Crossings + EdgeLength, Crossings + CrossingAngle. Combo: Hybrid. All graphs checked. Min nodes: 30. Postprocess off.

### Auto-select graph
- **Displayed experiment count** = checked Solo experiments + checked Combined experiments × number of combo types selected (All = 3).
- When the count goes from 3 or fewer to more than 3, **and** more than one graph is checked, the graph selection becomes `DEFAULT_GRAPH` only (a constant, currently a small placeholder).
- It fires only on that transition. The user can widen the selection again afterward without it being undone.

## Cards

- Order: by graph (`nodes` ascending, then name), then by experiment order (Solo, then Combined; combos Linear, Hybrid, Sequential).
- Caption: `<Label> / <graph> (N=<nodes>)`. Combined cards add a combo tag: `Cr+Angle [HY] / rl.graph4129 (N=42)`, with tags LN / HY / SQ.
- Short labels and colors: one color per base metric (`Cr, EL, Angle, CrFair, ELFair, SymH, SymV, SymR, Bends, MinMax, Planar`), used for Solo labels and for the second half of `Cr+X`.

## Other

- `scripts/clean-txt.sh`: deletes `static/images/**/*.txt` ("did not finish" markers). `--dry-run` lists files without deleting them.
- Landing page copy updated from the real counts in `data.json`.
- Remove dead commented-out code and unused CSS from the gallery component.
