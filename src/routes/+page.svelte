<script lang="ts">
    import Navbar from "./navbar/navbar.svelte";
    import { GradientButton } from "flowbite-svelte";
    import { base } from '$app/paths';
    import { label, type LayoutLabel } from "$lib/metrics.js";
    import MetricLabel from "$lib/MetricLabel.svelte";

    // Stories in the "Example Layouts" section, shown in one card with text wrapping around each
    // story's images (2 images float beside the text, alternating right/left; 3 images span the width).
    // Replace the filler text, and for each image:
    //   src:   a path under static/ (e.g. "examples/rl_symv.png"); empty shows a placeholder box
    //   label: label(metric, combo, graph, nodes), the same label the gallery shows,
    //          e.g. label("VerticalSymmetry", "HY", "rl.graph2234", 40) -> "Cr+SymV [HY] / rl.graph2234 (N=40)".
    //          Use null as the combo for a solo metric.
    // Set `fullWidth: true` on a story to show its images across the full width above the text,
    // even when there are only 2. A single image with `fullWidth` fills a half-width column beside the text.
    // Set `equalHeight: true` on a story to give all its images the same height: shorter images
    // are centered with white space around them, and the captions line up.
    type Story = {
        title?: string;
        paragraphs: string[];
        images: { src: string; label: LayoutLabel }[];
        fullWidth?: boolean;
        equalHeight?: boolean;
    };
    const stories: Story[] = [
        {
            title: "Applying edge length post-processing quickly improves layouts",
            paragraphs: [
                "By switching on \"Apply Edge Length Postprocessing,\" the layouts will have an extra step applied. This extra optimization fixes all of the variables for whatever metric is being optimized and then reduces the total edge length as much as possible.",
                "This step is very fast in practice, usually taking a small fraction of a second. Models that are improved by postprocessing with bend minimization include the crossing angle example shown to the right and edge bend example shown below.",
            ],
            images: [
                { src: "images/hy_CR+Angle/rl.graph121.svg", label: label("CrossingAngle", "HY", "rl.graph121", -1) },
                { src: "images/hy_CR+Angle+eb/rl.graph121.svg", label: label("CrossingAngle", "HY", "rl.graph121 with postprocessing", -1) },
            ],
        },
        {
            // title: "Consectetur adipiscing elit sed do eiusmod",
            paragraphs: [
                "In general, edge length minimization makes graph layouts much more readable. In our experiments, combining length minimization within the optimization can produce modest layout quality improvement, but applying the optimization in sequence at the end is easier and faster.",
            ],
            images: [
                { src: "images/hy_CR+BendMin/rl.graph525.svg", label: label("EdgeBends", "HY", "rl.graph525", -1) },
                { src: "images/hy_CR+BendMin+eb/rl.graph525.svg", label: label("EdgeBends", "HY", "rl.graph525 with postprocessing", -1) },
            ],
        },
        {
            title: "The combination techniques prioritize metrics differently",
            equalHeight: true,
            paragraphs: [
                "Our paper demonstrates that all three of the combination techniques shown here produce high-quality results on the combined optimization function (total crossings plus total edge bends). However, they go about it in different ways. Of course, optimizing the sum of the two metrics via linear combination (LN) directly will perform the best, and finds a good balance of the two aesthetic goals. With hybrid combination (HY) and sequential combination (SQ), the metric optimized first will be prioritized more, with sequential combination prioritizing crossings in these layouts much more than edge length.",
                "This can be seen visually: the layouts above go from streamlined layouts with straight long edges to layouts that take up slightly more space but have fewer crossings.",
                "There is a runtime tradeoff here as well: the linear combination model is often much slower than the sequential model, with the hybrid method falling in between."
            ],
            images: [
                { src: "images/am_CR+Bend/rl.graph525.svg", label: label("EdgeLength", "LN", "rl.graph525", -1) },
                { src: "images/hy_CR+Bend/rl.graph525.svg", label: label("EdgeLength", "HY", "rl.graph525", -1) },
                { src: "images/sq_CR+Bend/rl.graph525.svg", label: label("EdgeLength", "SQ", "rl.graph525", -1) },
            ],
        },
        {
            title: "Min-max crossings and planarization are opposed on where to put crossings",
            fullWidth: true,
            equalHeight: true,
            paragraphs: [
                "Generally, the min-max crossing model spreads edge crossings across the graph, and planarization concentrates crossings into one place. This leads to an interesting tradeoff exemplified in the above layouts. The maximum planarization layout has a few long edges that weave through the graph, crossing over many edges, while the min-max layout can add extra crossings as long as there are few crossings per edge.",
            ],
            images: [
                { src: "images/am_MinMax+eb/rl.graph5321.svg", label: label("MinMaxCrossings", null, "rl.graph5321", -1) },
                { src: "images/am_Planar+eb/rl.graph5321.svg", label: label("Planarization", null, "rl.graph5321", -1) },
            ],
        },
        {
            // title: "Min-max crossings and planarization are opposed",
            fullWidth: true,
            equalHeight: false,
            paragraphs: [
                "To remedy this, we recommended combining these metrics with crossing minimization in order to limit extraneous crossings. On the right, the same graph is shown with crossings + planarization optimized, giving a very readable layout. We show in our paper that this also speeds up optimization."
            ],
            images: [
                { src: "images/am_CR+Planar+eb/rl.graph5321.svg", label: label("Planarization", "LN", "rl.graph5321", -1) },
            ],
        },
        {
            title: "Global symmetry maximization creates interesting layouts",
            equalHeight: true,
            paragraphs: [
                "Symmetry is often described as an attractive property in a layout, but there is some debate about whether partially symmetric layouts fulfill this goal as well. Regardless, if enough of the graph is symmetric your eyes can tell: the three layouts above are the same graph, but it is easy to recognize that the left layout makes the graph symmetric across a horizontal line of reflection through the center of the layout, the middle optimizes for vertical reflection, and the right maps nodes and edges together after a 180-degree rotation.",
            ],
            images: [
                { src: "images/am_SymH+eb/rl.graph1336.svg", label: label("HorizontalSymmetry", null, "rl.graph1336", -1) },
                { src: "images/am_SymV+eb/rl.graph1336.svg", label: label("VerticalSymmetry", null, "rl.graph1336", -1) },
                { src: "images/am_SymR+eb/rl.graph1336.svg", label: label("RotationSymmetry", null, "rl.graph1336", -1) },
            ],
        },
    ];
</script>

<Navbar/>
<!-- pt-24 clears the fixed navbar -->
<div class="max-w-4xl mx-auto mt-0 flex flex-col items-center justify-center min-h-screen bg-gray-100 p-8 pt-24">
    <p class="text-lg md:text-xl text-gray-600 text-center mb-3 max-w-2xl">
        We present:
    </p>
    <p class="text-2xl md:text-4xl font-bold text-gray-900 text-center mb-10">CINDER: An expressive framework for optimal layered graph layouts</p>

    <div class="bg-white p-6 md:p-10 rounded-2xl shadow-lg max-w-3xl text-left space-y-6">
        <p class="text-lg leading-relaxed">
            This site has layouts for a subset of the graphs optimized in our experimental evaluation of CINDER.
            The gallery contains 200 graphs sampled from our experiment dataset comprised of <b>Rome-lib benchmark graphs</b> (rl), <b>AT&T benchmark graphs</b> (att), and our generated <b>random layered graphs</b> (rg).
            These graphs were optimized according to 11 individual aesthetic metrics, plus all metrics combined with crossing minimization using linear, hybrid, and sequential combinations, to demonstrate that CINDER is expressive with respect to different graph layout aesthetic criteria.
            The time limit for each layout was 10 minutes.
            We also include all layouts with & without edge length postprocessing.
            <b>This is around 12,000 layouts</b> just counting the ones that completed within the time limit, so the gallery may take a few seconds to load!
        </p>
        <p class="text-lg leading-relaxed">
            For a full copy of our paper, as well as the code used to generate these layouts, check out our <a class="underline text-blue-600 hover:text-blue-800" href="https://github.com/VisDunneRight/CINDER-expressive-framework">GitHub repository</a> (the code for this website is available <a class="underline text-blue-600 hover:text-blue-800" href="https://github.com/VisDunneRight/aesthetic-metrics-gallery">here</a>).
            Rome-lib and AT&T benchmarks are downloadable at <a class="underline text-blue-600 hover:text-blue-800" href="https://visdunneright.github.io/gd_benchmark_sets/">visdunneright.github.io/gd_benchmark_sets/</a>.
        </p>
        <div class="flex max-w-3xl justify-center"><GradientButton outline class="w-50 flex-none" size="lg" color="greenToBlue" href="{base}/gallery">View the Gallery!</GradientButton></div>
    </div>

    <section class="bg-white p-6 md:p-10 rounded-2xl shadow-lg max-w-3xl mt-10 space-y-6">
        <h2 class="text-2xl md:text-3xl font-bold text-gray-900 text-left">Examples from the Gallery</h2>
        {#each stories as story, si}
            {@const single = story.fullWidth && story.images.length === 1}
            {@const wide = !single && (story.fullWidth || story.images.length >= 3)}
            <!-- flow-root contains the floated images so each story starts below the last -->
            <article class="flow-root">
                <h3 class="text-xl font-semibold text-gray-900 mb-3">{story.title}</h3>
                <div class="grid gap-3 mb-4 {wide ? (story.images.length === 2 ? 'grid-cols-2' : 'grid-cols-3') : single ? 'grid-cols-1 sm:w-1/2' : 'grid-cols-2 sm:w-1/2'} {wide ? '' : si % 2 === 0 ? 'sm:float-right sm:ml-6' : 'sm:float-left sm:mr-6'}">
                    {#each story.images as image}
                        <!-- equalHeight: figures stretch to the row's height; the image grows to fill it, caption stays below -->
                        <figure class={story.equalHeight ? "flex flex-col" : ""}>
                            {#if image.src}
                                <img src="{base}/{image.src}" alt={image.label.alt} class="w-full rounded-lg object-contain ring-2 ring-gray-300 p-2 {story.equalHeight ? 'flex-1' : ''}" />
                            {:else}
                                <div class="w-full aspect-[4/3] {story.equalHeight ? 'flex-1' : ''} rounded-lg ring-2 ring-gray-300 bg-gray-50 flex items-center justify-center text-xs text-gray-400">Image placeholder</div>
                            {/if}
                            <figcaption class="mt-1 text-sm"><MetricLabel item={image.label} /></figcaption>
                        </figure>
                    {/each}
                </div>
                {#each story.paragraphs as paragraph}
                    <p class="text-lg leading-relaxed mb-4 last:mb-0">{paragraph}</p>
                {/each}
            </article>
        {/each}
    </section>
</div>