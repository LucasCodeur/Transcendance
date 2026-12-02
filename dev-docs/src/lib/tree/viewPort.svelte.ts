import {
	zoom,
	zoomIdentity,
	type ZoomBehavior,
	type ZoomTransform,
	type D3ZoomEvent
} from 'd3-zoom';
import { select, type Selection } from 'd3-selection';
import 'd3-transition';
import { untrack } from 'svelte'
import {
	panThreshold,
	minZoom,
	maxZoom,
	zoomTransitionMs
} from './constants.ts';

type ZoomEvent = D3ZoomEvent<SVGSVGElement, unknown>;

export class Viewport
{
	#transform = $state.raw<ZoomTransform>(zoomIdentity);
	isPanning = $state(false);

	#selection: Selection<SVGSVGElement, unknown, null, undefined> | null = null;

	#behavior: ZoomBehavior<SVGSVGElement, unknown> = zoom<SVGSVGElement, unknown>()
		.scaleExtent([minZoom, maxZoom])
		.clickDistance(panThreshold)
		.filter((event: Event) => {
			const e = event as MouseEvent;
			if ((e.ctrlKey && e.type !== 'wheel') || e.button)
				return false;
			if (e.type === 'dblclick' && (e.target as Element).closest('[data-node]'))
				return false;
			return true;
		})
		.on('zoom', (event: ZoomEvent) => {
			this.#transform = event.transform;
			const type = event.sourceEvent?.type;
			if (type === 'mousemove' || type === 'touchmove')
				this.isPanning = true;
		})
		.on('end', () => {
			this.isPanning = false;
		});

	get x(): number { return this.#transform.x; }
	get y(): number { return this.#transform.y; }
	get k(): number { return this.#transform.k; }

	get transform(): string { return this.#transform.toString(); }

	attach = (svg: SVGSVGElement): (() => void) =>
	{
		const initial = untrack(() => this.#transform);

		this.#selection = select(svg);
		this.#selection.call(this.#behavior);
		this.#selection.call(this.#behavior.transform, initial);

		return () => {
			this.#selection?.on('.zoom', null);
			this.#selection = null;
		};
	};
	reset = (animate = true): void =>
	{
		const selection = this.#selection;
		if (!selection)
			return;
		if (animate)
			selection.transition().duration(zoomTransitionMs).call(this.#behavior.transform, zoomIdentity);
		else
			selection.call(this.#behavior.transform, zoomIdentity);
	};

	zoomBy = (factor: number): void =>
	{
		this.#selection?.transition().duration(zoomTransitionMs).call(this.#behavior.scaleBy, factor);
	};

	slideTo = (x: number, y: number): void =>
	{
		const selection = this.#selection;
		if (!selection)
			return;

		const current = untrack(() => this.#transform);

		selection.call(this.#behavior.transform, current.translate(x, y));
		selection
			.transition()
			.duration(zoomTransitionMs)
			.call(this.#behavior.transform, zoomIdentity.scale(current.k));
	};
}
