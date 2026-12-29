// Shared metric definitions used by the gallery and the homepage examples.

// Combination types for "Combined with Crossings" experiments
export const COMBINED_TYPES = [
    { combo: "Linear Combination", label: "Linear", tag: "LN" },
    { combo: "Hybrid Combination", label: "Hybrid", tag: "HY" },
    { combo: "Sequential Combination", label: "Sequential", tag: "SQ" },
] as const;

export type ComboTag = (typeof COMBINED_TYPES)[number]["tag"];

// Base metrics. Index 0 (Crossings) only appears in the Solo section.
// `color` refers to the .color-N classes in app.css.
// TODO(placeholder text): edit `head` / `info` descriptions.
export const METRICS = [
    { key: "Crossings", short: "Cr", head: "Edge Crossings", info: "Minimize the number of times edges in the graph cross over each other" },
    { key: "EdgeLength", short: "EL", head: "Edge Length", info: "Minimize total edge length in terms of Manhattan distance" },
    { key: "CrossingAngle", short: "Angle", head: "Crossing Angle", info: "Make the angles formed by all intersecting edges as close as possible to 90 degrees (layouts with this metric are drawn with straight line edges to emphasize the crossing angle)" },
    { key: "CrossingFairness", short: "CrFair", head: "Crossing Fairness", info: "Minimize the difference in number of crossings per node between the group of nodes colored blue and the group colored gray" },
    { key: "LengthFairness", short: "ELFair", head: "Length Fairness", info: "Minimize the difference in edge length per node between the group of nodes colored blue and the group colored gray" },
    { key: "HorizontalSymmetry", short: "SymH", head: "Horizontal Symmetry", info: "Maximize the number of nodes which are mirrored across a horizontal axis of symmetry" },
    { key: "VerticalSymmetry", short: "SymV", head: "Vertical Symmetry", info: "Maximize the number of nodes which are mirrored across a vertical axis of symmetry" },
    { key: "RotationSymmetry", short: "SymR", head: "Rotational Symmetry", info: "Maximize the number of nodes which are mapped onto another node by a 180-degree rotation of the layout" },
    { key: "EdgeBends", short: "Bends", head: "Edge Bends", info: "Minimize the number of bends along edges that span multiple layers" },
    { key: "MinMaxCrossings", short: "MinMax", head: "Min-Max Crossings", info: "Minimize the maximum number of edge crossings on any individual edge" },
    { key: "Planarization", short: "Planar", head: "Planarization", info: "Minimize the number of planarization edges such that when the planarization edges are removed the graph is planar (no edge crossings)" },
].map((m, i) => ({ ...m, color: `color-${i + 1}` }));

export type MetricKey =
    | "Crossings" | "EdgeLength" | "CrossingAngle" | "CrossingFairness" | "LengthFairness"
    | "HorizontalSymmetry" | "VerticalSymmetry" | "RotationSymmetry" | "EdgeBends"
    | "MinMaxCrossings" | "Planarization";

// What a layout label shows: the metric, the combination type (-1 = solo), and the graph.
export type LayoutLabel = { metricIdx: number; comboIdx: number; alt: string; nodes: number };

// Build a label by name, e.g. label("VerticalSymmetry", "HY", "rl.graph2234", 40)
// for "Cr+SymV [HY] / rl.graph2234 (N=40)". Omit the combo (or pass null) for a solo metric.
export function label(metric: MetricKey, combo: ComboTag | null, alt: string, nodes: number): LayoutLabel {
    return {
        metricIdx: METRICS.findIndex(m => m.key === metric),
        comboIdx: combo ? COMBINED_TYPES.findIndex(c => c.tag === combo) : -1,
        alt,
        nodes,
    };
}
