import { untrack } from 'svelte';
import { select, type Selection } from 'd3-selection';
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import 'd3-transition';
import { minZoom, maxZoom, panThreshold, zoomTransitionMs } from './constants.ts';

export class Viewport {
	#transform = $state.raw<ZoomTransform>(zoomIdentity);
	isPanning = $state(false);
	settledK = $state(1);
	locked = false;

	#selection: Selection<SVGSVGElement, unknown, null, undefined> | null = null;
	#behavior: ZoomBehavior<SVGSVGElement, unknown>;

	constructor() {
		this.#behavior = zoom<SVGSVGElement, unknown>()
			.scaleExtent([minZoom, maxZoom])
			.clickDistance(panThreshold)
			.wheelDelta((event: WheelEvent) => {
				const delta = event.deltaY || event.deltaX;
				const unit = event.deltaMode === 1 ? 0.05 : event.deltaMode ? 1 : 0.002;
				return -delta * unit * (event.ctrlKey ? 10 : 1);
			})
			.filter((event) => {
				if (event.ctrlKey && event.type !== 'wheel') return false;
				if (event.button) return false;
				if (event.type === 'dblclick' && (event.target as Element).closest('[data-node]')) return false;
				return true;
			})
			.on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
				this.#transform = event.transform;
				const type = event.sourceEvent?.type;
				if (!this.locked && (type === 'mousemove' || type === 'touchmove')) this.isPanning = true;
			})
			.on('end', (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
				this.isPanning = false;
				const source = event.sourceEvent;
				if (source?.type === 'wheel' && source.shiftKey) this.settledK = event.transform.k;
			});

		const constrain = this.#behavior.constrain();
		this.#behavior.constrain((transform, extent, translateExtent) =>
			this.locked ? this.#transform : constrain(transform, extent, translateExtent)
		);
	}

	get x(): number {
		return this.#transform.x;
	}

	get y(): number {
		return this.#transform.y;
	}

	get k(): number {
		return this.#transform.k;
	}

	get transform(): string {
		return this.#transform.toString();
	}

	attach = (svg: SVGSVGElement) => {
		const initial = untrack(() => this.#transform);
		this.#selection = select(svg);
		this.#selection.call(this.#behavior).call(this.#behavior.transform, initial);

		return () => {
			this.#selection?.on('.zoom', null);
			this.#selection?.interrupt();
			this.#selection = null;
		};
	};

	#animateTo(target: ZoomTransform): void {
		if (!this.#selection) return;
		this.#selection.transition().duration(zoomTransitionMs).call(this.#behavior.transform, target);
	}

	reset(animate = true): void {
		if (!this.#selection) return;
		if (animate) this.#animateTo(zoomIdentity);
		else this.#selection.call(this.#behavior.transform, zoomIdentity);
		this.settledK = 1;
	}

	zoomBy(factor: number): void {
		if (!this.#selection) return;
		this.#selection
			.transition()
			.duration(zoomTransitionMs)
			.call(this.#behavior.scaleBy, factor)
			.on('end', () => (this.settledK = this.#transform.k));
	}

	slideTo(x: number, y: number): void {
		if (!this.#selection) return;
		const current = this.#transform;
		this.#selection.interrupt().call(this.#behavior.transform, current.translate(x, y));
		this.#animateTo(zoomIdentity.scale(current.k));
	}

	centerOn(x: number, y: number, k = this.#transform.k): void {
		this.#animateTo(zoomIdentity.scale(k).translate(-x, -y));
	}
}
