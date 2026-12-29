<script lang="ts">
    import { METRICS, COMBINED_TYPES, type LayoutLabel } from "./metrics.js";

    // A layout's label, as shown under gallery images: e.g. "Cr+SymV [HY] / rl.graph2234 (N=40)".
    let { item }: { item: LayoutLabel } = $props();
</script>

{#if item.comboIdx >= 0}
    <span class="{METRICS[0].color} font-bold">{METRICS[0].short}</span>+<span class="{METRICS[item.metricIdx].color} font-bold">{METRICS[item.metricIdx].short}</span>
    <span class="text-xs font-semibold text-gray-500">[{COMBINED_TYPES[item.comboIdx].tag}]</span>
{:else}
    <span class="{METRICS[item.metricIdx].color} font-bold">{METRICS[item.metricIdx].short}</span>
{/if}
/ {item.alt}
{#if item.nodes > 0}
    <span>(N={item.nodes})</span>
{:else}
    <span> </span>
{/if}