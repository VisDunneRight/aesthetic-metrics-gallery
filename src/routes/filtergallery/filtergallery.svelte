<script lang="ts">
    import { onMount } from "svelte";
    import { fade } from "svelte/transition";
    import { cubicOut } from "svelte/easing";
    import { Toggle, Button, Label, Range, Dropdown, Checkbox, Radio, Search, Hr, Select, Popover } from 'flowbite-svelte';
    import { base } from "$app/paths";
    import { METRICS, COMBINED_TYPES } from "$lib/metrics.js";
    import MetricLabel from "$lib/MetricLabel.svelte";
    import { QuestionCircleSolid, ChevronDownOutline, AdjustmentsHorizontalOutline, QuestionCircleOutline } from 'flowbite-svelte-icons';

    // ---- Data model (static/data.json is generated externally; treat as read-only) ----
    type Combo = "Solo" | "Linear Combination" | "Hybrid Combination" | "Sequential Combination";
    type Entry = {
        src: string;
        nodes: number;
        exp: string;
        alt: string;
        combo: Combo;
        postprocess: boolean;
    };
    type Item = Entry & {
        metricIdx: number;   // index into METRICS (for combined: the non-Crossings metric)
        combined: boolean;   // "Crossings + X"
        comboIdx: number;    // index into COMBINED_TYPES, -1 for Solo
        graphIdx: number;    // index into graphs (sorted by nodes)
    };

    const INCOMPLETE_SRC = "images/incomplete.png";

    // Graph shown on page load, and auto-selected when more than AUTO_SELECT_THRESHOLD experiments are displayed.
    const DEFAULT_GRAPH = "rl.graph2234";
    const AUTO_SELECT_THRESHOLD = 3;

    const SOLO = METRICS.map((m, i) => ({ idx: i, label: m.key }));
    const COMBINED = METRICS.slice(1).map((m, i) => ({ idx: i + 1, label: `Crossings + ${m.key}` }));

    // ---- State ----
    let items: Item[] = [];
    let graphs: { name: string; nodes: number; checked: boolean }[] = [];

    let soloChecked = SOLO.map(() => true);           // all solo experiments
    let combinedChecked = COMBINED.map(() => true);   // all combined experiments
    let comboType: string = "Hybrid Combination";
    const comboOptions = [
        ...COMBINED_TYPES.map(c => ({ value: c.combo, name: c.label })),
        { value: "All", name: "All" },
    ];
    let postprocess = false;
    let minValue = 25;
    let minLimit = 10;
    let maxLimit = 200;
    let searchTerm = "";
    let visible = false;
    let filterPanel: HTMLDivElement;

    // Close the experiment filter when clicking anywhere outside the filter panel
    function handleWindowClick(e: MouseEvent) {
        if (visible && filterPanel && !filterPanel.contains(e.target as Node)) visible = false;
    }

    onMount(async () => {
        const response = await fetch(`${base}/data.json`);
        const data: Entry[] = await response.json();

        // Graph list: unique names sorted by node count, then name
        const nodesByGraph = new Map<string, number>();
        for (const d of data) nodesByGraph.set(d.alt, d.nodes);
        graphs = [...nodesByGraph.entries()]
            .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
            .map(([name, nodes]) => ({ name, nodes, checked: false }));
        selectGraph(defaultGraph());   // start with only the default graph shown
        const graphIndex = new Map(graphs.map((g, i) => [g.name, i]));
        minLimit = Math.floor(graphs[0]?.nodes ?? 10);
        maxLimit = Math.ceil((graphs[graphs.length - 1]?.nodes ?? 200) / 5) * 5;

        const metricIndex = new Map(METRICS.map((m, i) => [m.key, i]));
        items = data.flatMap(d => {
            const parts = d.exp.split("+").map(s => s.trim());
            const combined = parts.length === 2 && parts[0] === "Crossings";
            const metricIdx = metricIndex.get(combined ? parts[1] : d.exp);
            if (metricIdx === undefined) return [];
            const comboIdx = COMBINED_TYPES.findIndex(c => c.combo === d.combo);
            if (combined === (comboIdx === -1)) return [];
            return [{ ...d, metricIdx, combined, comboIdx, graphIdx: graphIndex.get(d.alt)! }];
        });
    });

    // ---- Derived ----
    $: selectedCombos = comboType === "All" ? COMBINED_TYPES.map(c => c.combo as string) : [comboType];
    $: displayedCount = soloChecked.filter(Boolean).length + combinedChecked.filter(Boolean).length * selectedCombos.length;
    $: checkedGraphs = graphs.filter(g => g.checked).length;
    $: allGraphs = graphs.length > 0 && checkedGraphs === graphs.length;
    $: selectedGraph = allGraphs ? undefined : graphs.find(g => g.checked)?.name;
    $: filteredGraphs = graphs.filter(g => g.name.toLowerCase().includes(searchTerm?.toLowerCase() ?? ""));

    // Auto-select a single graph when crossing the display threshold
    let prevCount = 0;
    $: {
        if (prevCount <= AUTO_SELECT_THRESHOLD && displayedCount > AUTO_SELECT_THRESHOLD && graphs.filter(g => g.checked).length > 1) {
            selectGraph(defaultGraph());
        }
        prevCount = displayedCount;
    }

    // Cards are independent of the postprocess toggle: each card holds both variants,
    // so toggling only swaps which one is visible (no DOM rebuild, both images preloaded).
    $: cards = buildCards(items, graphs, allGraphs, soloChecked, combinedChecked, selectedCombos, minValue);

    type Card = { key: string; info: Item; plain?: Item; post?: Item };

    function buildCards(
        items: Item[], graphs: { checked: boolean }[], allGraphs: boolean,
        soloChecked: boolean[], combinedChecked: boolean[], selectedCombos: string[],
        minValue: number
    ): Card[] {
        const byKey = new Map<string, Card>();
        for (const it of filterItems(items, graphs, allGraphs, soloChecked, combinedChecked, selectedCombos, minValue)) {
            const key = `${it.alt}|${it.exp}|${it.combo}`;
            let card = byKey.get(key);
            if (!card) byKey.set(key, (card = { key, info: it }));
            card[it.postprocess ? "post" : "plain"] = it;
        }
        return [...byKey.values()];
    }

    function filterItems(
        items: Item[], graphs: { checked: boolean }[], allGraphs: boolean,
        soloChecked: boolean[], combinedChecked: boolean[], selectedCombos: string[],
        minValue: number
    ): Item[] {
        return items
            .filter(it =>
                graphs[it.graphIdx]?.checked &&
                (!allGraphs || it.nodes >= minValue) &&
                (it.combined
                    ? combinedChecked[it.metricIdx - 1] && selectedCombos.includes(it.combo)
                    : soloChecked[it.metricIdx]))
            .sort((a, b) =>
                a.graphIdx - b.graphIdx ||
                Number(a.combined) - Number(b.combined) ||
                a.metricIdx - b.metricIdx ||
                a.comboIdx - b.comboIdx);
    }

    // ---- Actions ----
    function defaultGraph(): string | undefined {
        return graphs.some(g => g.name === DEFAULT_GRAPH) ? DEFAULT_GRAPH : graphs[0]?.name;
    }

    // "Show all" checks every graph; unchecking it falls back to a single default graph.
    function setAllGraphs(checked: boolean) {
        if (checked) {
            graphs = graphs.map(g => ({ ...g, checked: true }));
        } else {
            selectGraph(defaultGraph());
            minValue = minLimit;
        }
    }

    // Radio-style selection: choosing a graph deselects all others.
    function selectGraph(name: string | undefined) {
        graphs = graphs.map(g => ({ ...g, checked: g.name === name }));
    }

    function toggleSection(checked: boolean[]): boolean[] {
        const target = !checked.every(Boolean);
        return checked.map(() => target);
    }

    // ---- Zoomed image overlay ----
    type Zoom = { src: string; alt: string; item: Item; source: HTMLImageElement; width: number; height: number };
    // `zoomed` keeps its data after closing so the zoom-out transition can still read it;
    // `zoomOpen` controls whether the overlay is shown.
    let zoomed: Zoom | null = null;
    let zoomOpen = false;
    let hiddenSrc: string | null = null; // card image hidden while its zoomed copy is on screen

    function zoomSize(w: number, h: number) {
        const aspect = w / h;
        const width = Math.min(window.innerWidth * 0.9, window.innerHeight * 0.85 * aspect);
        return { width, height: width / aspect };
    }

    function showZoom(source: HTMLImageElement, item: Item) {
        const { src, alt } = item;
        const size = source.naturalWidth
            ? zoomSize(source.naturalWidth, source.naturalHeight)
            : zoomed ? { width: zoomed.width, height: zoomed.height } // not loaded yet: keep size until the overlay image loads
            : zoomSize(source.width, source.height);
        zoomed = { src, alt, item, source, ...size };
        zoomOpen = true;
        hiddenSrc = src;
    }

    function openZoom(e: MouseEvent, item: Item) {
        e.stopPropagation();
        showZoom((e.currentTarget as HTMLElement).querySelector("img")!, item);
    }

    function closeZoom() {
        zoomOpen = false;
    }

    // The variant currently shown on a card, if it has a zoomable image.
    function zoomableVariant(card: Card): Item | undefined {
        const v = postprocess ? card.post : card.plain;
        return v && v.src !== INCOMPLETE_SRC && !failed.has(v.src) ? v : undefined;
    }

    // Arrow keys: move the zoom to the previous/next card's image, skipping cards without one.
    function stepZoom(dir: 1 | -1) {
        if (!zoomed) return;
        const current = zoomed.src;
        const start = cards.findIndex(c => zoomableVariant(c)?.src === current);
        if (start < 0) return;
        for (let i = start + dir; i >= 0 && i < cards.length; i += dir) {
            const v = zoomableVariant(cards[i]);
            if (!v) continue;
            const source = document.querySelector<HTMLImageElement>(`img[data-zoom-src="${CSS.escape(v.src)}"]`);
            if (!source) continue;
            // Keep the card in view so closing animates back to it
            source.scrollIntoView({ block: "nearest", behavior: "instant" });
            showZoom(source, v);
            return;
        }
    }

    function handleKeydown(e: KeyboardEvent) {
        if (!zoomOpen) return;
        if (e.key === "Escape") closeZoom();
        else if (e.key === "ArrowRight") { e.preventDefault(); stepZoom(1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); stepZoom(-1); }
    }

    // Lazy-loaded card images may not have their size yet when navigated to; size from the overlay image once it loads.
    function handleZoomLoad(e: Event) {
        const img = e.currentTarget as HTMLImageElement;
        if (zoomed && img.naturalWidth) zoomed = { ...zoomed, ...zoomSize(img.naturalWidth, img.naturalHeight) };
    }

    // Animates the overlay image from/to the card image's on-screen position (FLIP).
    // Measured when the transition starts, so closing returns to the card's current position.
    function zoomFrom(node: HTMLElement, { source }: { source: HTMLElement }) {
        const from = source.getBoundingClientRect();
        const to = node.getBoundingClientRect();
        const dx = from.left + from.width / 2 - (to.left + to.width / 2);
        const dy = from.top + from.height / 2 - (to.top + to.height / 2);
        const scale = from.width / to.width;
        return {
            duration: 350,
            easing: cubicOut,
            css: (t: number, u: number) => `transform: translate(${dx * u}px, ${dy * u}px) scale(${scale + (1 - scale) * t});`,
        };
    }

    // Lock page scroll while zoomed so the card doesn't move away underneath
    $: if (typeof document !== "undefined") document.documentElement.style.overflow = zoomOpen ? "hidden" : "";

    let failed = new Set<string>();
    function handleImgError(src: string) {
        failed.add(src);
        failed = failed;
    }
</script>

<svelte:window on:click={handleWindowClick} on:keydown={handleKeydown} />

<div class="max-w-5xl mx-auto m-2">
    <div bind:this={filterPanel} class="sticky-div rounded-br-lg rounded-bl-lg hidden sm:block overflow-y-auto md:overflow-y-visible p-2 pt-12 md:pt-16">
        <div class="flex items-center md:mb-2">
            {#if allGraphs}
                <div class="ms-3 me-3 w-75 hidden md:block">
                    <Label>Min nodes: {minValue}</Label>
                    <Range id="range-steps" min={minLimit} max={maxLimit} bind:value={minValue} step=5 color="dark" />
                </div>
            {/if}
            <Toggle bind:checked={postprocess} class="me-3 flex-none md:flex-initial" color="teal">Apply Edge Length Postprocessing</Toggle>
            <div class="flex-grow"></div>
            <Button outline color="green" class="me-3 invisible md:visible flex-none">Choose Graph<ChevronDownOutline class="w-4 h-4 ms-2 text-blue dark:text-white" /></Button>
            <Dropdown class="overflow-y-auto px-3 pb-3 text-sm w-80 max-h-[60vh] me-3 hidden md:block" placement='bottom'>
                <div slot="header" class="p-3">
                    <Search size="md" bind:value={searchTerm}/>
                    <Checkbox checked={allGraphs} on:change={(e) => setAllGraphs((e.target as HTMLInputElement).checked)} class="mt-2" color="green">Show all</Checkbox>
                </div>
                {#each filteredGraphs as graph (graph.name)}
                    <li class="rounded-sm p-2 hover:bg-gray-100 dark:hover:bg-gray-600">
                        <Radio name="graph-choice" value={graph.name} group={selectedGraph} on:change={() => selectGraph(graph.name)} color="green">{graph.name} (N={graph.nodes})</Radio>
                    </li>
                {/each}
            </Dropdown>
            <Button on:click={() => (visible = !visible)} class="me-3 flex-none" color="blue">
                <AdjustmentsHorizontalOutline class="pe-1" /> Filter Models
            </Button>
        </div>

        {#if visible}
            <Hr classHr="mt-6 mb-3" />
            <div class="flex gap-4 items-center mt-3 mb-2">
                <p class="w-64 flex-1 text-sm font-medium text-gray-700">
                    <span class="font-bold">Solo Metrics</span>
                    <button id="b-solo">
                        <QuestionCircleSolid class="w-5 h-5 ms-1" />
                        <span class="sr-only">Show information</span>
                    </button>
                    <Popover triggeredBy="#b-solo" class="w-72 text-sm font-light text-gray-500 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400" placement="bottom-start">
                        <div class="p-3 space-y-2">
                            <!-- TODO(placeholder text) -->
                            <h3 class="font-semibold text-gray-900 dark:text-white">Individual Aesthetic Metrics</h3>
                            Each graph was run with constraints for only one metric added to the model.
                            Some of the layouts are a bit silly-looking (see crossing angle, symmetry, etc.), but they can be combined with other metrics to produce attractive layouts.
                        </div>
                    </Popover>
                </p>
                <Button on:click={() => (soloChecked = toggleSection(soloChecked))} class="flex-none" size="sm" outline color="blue">
                    {soloChecked.every(Boolean) ? "Deselect All" : "Select All"}
                </Button>
            </div>
            <div class="flex flex-wrap gap-2 mb-3">
                {#each SOLO as m, i}
                    <Checkbox bind:checked={soloChecked[i]} color="blue">{m.label}</Checkbox>
                    <button id={`bt${m.idx}`} class="me-2">
                        <QuestionCircleOutline class="w-5 h-5" />
                        <span class="sr-only">Show information</span>
                    </button>
                    <Popover triggeredBy={`#bt${m.idx}`} class="w-72 text-sm font-light text-gray-500 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400" placement="bottom-start">
                        <div class="p-3 space-y-2">
                            <h3 class="font-semibold text-gray-900 dark:text-white">{METRICS[m.idx].head} (<span class={METRICS[m.idx].color}>{METRICS[m.idx].short}</span>)</h3>
                            {METRICS[m.idx].info}
                        </div>
                    </Popover>
                {/each}
            </div>

            <Hr classHr="my-3" />
            <div class="flex gap-4 items-center mt-3 mb-2">
                <p class="w-64 flex-1 text-sm font-medium text-gray-700">
                    <span class="font-bold">Combined with Crossing Minimization</span>
                    <button id="b-combined">
                        <QuestionCircleSolid class="w-5 h-5 ms-1" />
                        <span class="sr-only">Show information</span>
                    </button>
                    <Popover triggeredBy="#b-combined" class="w-72 text-sm font-light text-gray-500 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-400" placement="bottom-start">
                        <div class="p-3 space-y-2">
                            <!-- TODO(placeholder text) -->
                            <h3 class="font-semibold text-gray-900 dark:text-white">Metric + Crossing Minimization</h3>
                            Each graph in this section was optimized for a metric together with crossing minimization.<br>
                            <div><span class="font-bold">Linear (LN):</span> the objective minimized is the sum of the two objectives.</div>
                            <div><span class="font-bold">Hybrid (HY):</span> minimize crossings, then minimize the second objective subject to not increasing the number of crossings.</div>
                            <div><span class="font-bold">Sequential (SQ):</span> minimize crossings, then fix the crossings in place and minimize the second objective.</div>
                        </div>
                    </Popover>
                </p>
                <div class="w-36 flex-none">
                    <Select size="sm" items={comboOptions} bind:value={comboType} disabled={!combinedChecked.some(Boolean)} placeholder="" />
                </div>
                <Button on:click={() => (combinedChecked = toggleSection(combinedChecked))} class="flex-none" size="sm" outline color="blue">
                    {combinedChecked.every(Boolean) ? "Deselect All" : "Select All"}
                </Button>
            </div>
            <div class="flex flex-wrap gap-2 mb-3">
                {#each COMBINED as m, i}
                    <Checkbox bind:checked={combinedChecked[i]} color="blue">{m.label}</Checkbox>
                {/each}
            </div>
        {/if}
    </div>

    <div class="h-10 sm:hidden"></div>
    <div class="grid grid-cols-2 md:grid-cols-3 gap-4 p-2 mt-5">
        {#each cards as card (card.key)}
            {@const item = card.info}
            <div class="relative ring-2 ring-gray-300 p-2 pb-12 md:pb-7 rounded-lg flex justify-center">
                <!-- Both variants share one grid cell; only the active one is visible -->
                <div class="grid place-items-center w-full">
                    {#each [card.plain, card.post] as variant, vi}
                        <div class="[grid-area:1/1] flex justify-center {(vi === 1) === postprocess ? '' : 'invisible'}" aria-hidden={(vi === 1) !== postprocess}>
                            {#if !variant || failed.has(variant.src)}
                                <p class="font-bold pb-4 text-gray-500">Image not available</p>
                            {:else if variant.src === INCOMPLETE_SRC}
                                <p class="font-bold pb-4">Did not complete within 10 minutes</p>
                            {:else}
                                <button type="button" class="flex justify-center cursor-zoom-in" tabindex={(vi === 1) === postprocess ? 0 : -1} on:click={(e) => openZoom(e, variant)}>
                                    <img src={`${base}/${variant.src}`} alt={variant.alt} data-zoom-src={variant.src} loading="lazy" decoding="async" on:error={() => handleImgError(variant.src)} class="max-w-full rounded-lg max-h-60 object-contain {hiddenSrc === variant.src ? 'opacity-0' : ''}" />
                                </button>
                            {/if}
                        </div>
                    {/each}
                </div>
                <div class="absolute bottom-0 left-0 text-gray text-sm p-2 w-full">
                    <MetricLabel {item} />
                </div>
            </div>
        {/each}
    </div>
</div>

{#if zoomOpen && zoomed}
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <div class="fixed inset-0 z-50 flex items-center justify-center cursor-zoom-out" on:click|stopPropagation={closeZoom}>
        <div class="absolute inset-0 bg-black/60" transition:fade={{ duration: 300 }}></div>
        <div class="relative">
            <img
                src={`${base}/${zoomed.src}`}
                alt={zoomed.alt}
                style="width: {zoomed.width}px; height: {zoomed.height}px;"
                class="relative rounded-lg bg-white shadow-2xl"
                transition:zoomFrom={{ source: zoomed.source }}
                on:load={handleZoomLoad}
                on:outroend={() => { if (!zoomOpen) hiddenSrc = null; }}
            />
            <!-- Caption sits just below the image so the image stays centered -->
            <div class="absolute top-full left-1/2 -translate-x-1/2 mt-3 whitespace-nowrap rounded-lg bg-white px-3 py-1 text-sm text-gray-700 shadow-lg" transition:fade={{ duration: 200 }}>
                <MetricLabel item={zoomed.item} />
            </div>
        </div>
    </div>
{/if}

<style>
    .sticky-div {
        position: sticky;
        top: 20px;
        background-color: #f8f8f8;
        border: 1px solid #ddd;
        z-index: 15;
        max-height: calc(100vh);
    }
</style>
