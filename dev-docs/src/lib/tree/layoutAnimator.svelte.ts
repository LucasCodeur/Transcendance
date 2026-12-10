import { forceSimulation, type Simulation, type SimulationNodeDatum } from 'd3-force';
import type { RenderNode, RenderLink } from './types.ts';
import {
	animationStrength,
	animationVelocityDecay,
	animationMaxTicks,
	animationStagger,
	animationExitStrength,
	animationExitStagger,
	animationExitDistance
} from './constants.ts';

type AnimatedNode = RenderNode &
	SimulationNodeDatum & {
		x: number;
		y: number;
		tx: number;
		ty: number;
		sx: number;
		sy: number;
		total: number;
		opacity: number;
		exiting: boolean;
		anchor: string | null;
		delay: number;
		released: boolean;
	};

export type VisibleNode = RenderNode & { opacity: number; exiting: boolean };

export type VisibleLink = {
	key: string;
	type: RenderLink['type'];
	source: string;
	target: string;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
	opacity: number;
};

type Point = { x: number; y: number };

export class LayoutAnimator {
	nodes = $state.raw<VisibleNode[]>([]);
	links = $state.raw<VisibleLink[]>([]);

	#simulation: Simulation<AnimatedNode, undefined> | null = null;
	#current = new Map<string, AnimatedNode>();
	#links = new Map<string, RenderLink>();
	#ticks = 0;
	#maxTicks = animationMaxTicks;

	update(nodes: RenderNode[], links: RenderLink[], shift: Point = { x: 0, y: 0 }): void {
		this.#simulation?.stop();

		const next = new Map<string, AnimatedNode>();

		for (const node of nodes) {
			const previous = this.#current.get(node.id);
			const x = previous ? previous.x - shift.x : node.x;
			const y = previous ? previous.y - shift.y : node.y;
			next.set(node.id, {
				...node,
				x,
				y,
				vx: 0,
				vy: 0,
				tx: node.x,
				ty: node.y,
				sx: x,
				sy: y,
				total: Math.hypot(node.x - x, node.y - y),
				opacity: previous?.opacity ?? 0,
				exiting: false,
				anchor: null,
				delay: 0,
				released: previous !== undefined
			});
		}

		for (const [id, previous] of this.#current) {
			if (next.has(id)) continue;
			const x = previous.x - shift.x;
			const y = previous.y - shift.y;
			next.set(id, {
				...previous,
				x,
				y,
				vx: 0,
				vy: 0,
				tx: x,
				ty: y,
				sx: x,
				sy: y,
				exiting: true,
				anchor: null,
				delay: 0,
				released: false
			});
		}

		const nextLinks = new Map(links.map((link) => [link.key, link]));
		for (const [key, link] of this.#links) {
			if (!nextLinks.has(key) && next.has(link.source) && next.has(link.target)) nextLinks.set(key, link);
		}

		const neighbors = new Map<string, string[]>();
		for (const link of nextLinks.values()) {
			if (!neighbors.has(link.source)) neighbors.set(link.source, []);
			if (!neighbors.has(link.target)) neighbors.set(link.target, []);
			neighbors.get(link.source)!.push(link.target);
			neighbors.get(link.target)!.push(link.source);
		}

		const stayed = [...next.values()].filter((node) => !node.exiting && node.released);
		const entering = [...next.values()].filter((node) => !node.exiting && !node.released);
		const exiting = [...next.values()].filter((node) => node.exiting);

		let maxDelay = 0;

		if (entering.length > 0) {
			const sources = stayed.length > 0 ? stayed : entering.filter((node) => node.tx === 0 && node.ty === 0);
			const hops = new Map<string, number>(sources.map((node) => [node.id, 0]));
			const queue = sources.map((node) => node.id);

			for (const node of sources) {
				if (!node.released) {
					node.x = node.sx = node.tx;
					node.y = node.sy = node.ty;
					node.released = true;
				}
			}

			while (queue.length > 0) {
				const id = queue.shift()!;
				const from = next.get(id)!;
				for (const neighborId of neighbors.get(id) ?? []) {
					const neighbor = next.get(neighborId);
					if (!neighbor || neighbor.exiting || neighbor.released || hops.has(neighborId)) continue;
					const hop = hops.get(id)! + 1;
					hops.set(neighborId, hop);
					neighbor.anchor = id;
					neighbor.delay = (hop - 1) * animationStagger;
					neighbor.x = from.x;
					neighbor.y = from.y;
					maxDelay = Math.max(maxDelay, neighbor.delay);
					queue.push(neighborId);
				}
			}
		}

		if (exiting.length > 0) {
			const hops = new Map<string, number>(stayed.map((node) => [node.id, 0]));
			const queue = stayed.map((node) => node.id);
			let maxHop = 0;

			while (queue.length > 0) {
				const id = queue.shift()!;
				for (const neighborId of neighbors.get(id) ?? []) {
					const neighbor = next.get(neighborId);
					if (!neighbor || !neighbor.exiting || hops.has(neighborId)) continue;
					const hop = hops.get(id)! + 1;
					hops.set(neighborId, hop);
					neighbor.anchor = id;
					maxHop = Math.max(maxHop, hop);
					queue.push(neighborId);
				}
			}

			for (const node of exiting) {
				const hop = hops.get(node.id) ?? maxHop;
				node.delay = (maxHop - hop) * animationExitStagger;
				maxDelay = Math.max(maxDelay, node.delay);
			}
		}

		this.#current = next;
		this.#links = nextLinks;
		this.#ticks = 0;
		this.#maxTicks = animationMaxTicks + maxDelay;

		if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			this.#finish();
			return;
		}

		this.#simulation = forceSimulation([...next.values()])
			.force('spring', () => this.#spring())
			.velocityDecay(animationVelocityDecay)
			.alphaDecay(0)
			.on('tick', () => this.#tick());
	}

	stop(): void {
		this.#simulation?.stop();
		this.#simulation = null;
	}

	#spring(): void {
		for (const node of this.#current.values()) {
			const anchor = node.anchor ? this.#current.get(node.anchor) : undefined;

			if (!node.released) {
				if (this.#ticks < node.delay) {
					if (!node.exiting && anchor) {
						node.x = anchor.x;
						node.y = anchor.y;
					}
					node.vx = 0;
					node.vy = 0;
					continue;
				}
				node.released = true;
				node.sx = node.x;
				node.sy = node.y;
				if (node.exiting) {
					node.tx = anchor?.x ?? 0;
					node.ty = anchor?.y ?? 0;
				}
				node.total = Math.hypot(node.tx - node.sx, node.ty - node.sy);
			}

			if (node.exiting) {
				node.tx = anchor?.x ?? 0;
				node.ty = anchor?.y ?? 0;
			}

			const strength = node.exiting ? animationExitStrength : animationStrength;
			node.vx! += (node.tx - node.x) * strength;
			node.vy! += (node.ty - node.y) * strength;
		}
	}

	#tick(): void {
		this.#ticks++;
		this.#removeArrived();
		this.#publish();
		if (this.#settled() || this.#ticks >= this.#maxTicks) {
			this.#simulation?.stop();
			this.#finish();
		}
	}

	#removeArrived(): void {
		for (const [id, node] of this.#current) {
			if (!node.exiting || !node.released) continue;
			if (Math.hypot(node.tx - node.x, node.ty - node.y) > animationExitDistance) continue;
			this.#current.delete(id);
			for (const other of this.#current.values()) {
				if (other.anchor === id) other.anchor = node.anchor;
			}
		}
	}

	#settled(): boolean {
		for (const node of this.#current.values()) {
			if (!node.released) return false;
			const distance = Math.hypot(node.tx - node.x, node.ty - node.y);
			if (node.exiting) return false;
			if (distance > 0.5 || Math.abs(node.vx ?? 0) > 0.5 || Math.abs(node.vy ?? 0) > 0.5) return false;
		}
		return true;
	}

	#progress(node: AnimatedNode): number {
		if (!node.released) return 0;
		if (node.total < 1) return 1;
		const left = Math.hypot(node.tx - node.x, node.ty - node.y);
		return Math.min(1, Math.max(0, 1 - left / node.total));
	}

	#layer(node: AnimatedNode): number {
		if (node.exiting) return -2000 + node.delay;
		if (node.anchor !== null) return -1000 - node.delay;
		return 0;
	}

	#publish(): void {
		for (const node of this.#current.values()) {
			if (!node.released) continue;
			const progress = this.#progress(node);
			node.opacity = node.exiting ? Math.min(node.opacity, 1 - progress) : Math.max(node.opacity, progress);
		}

		this.nodes = [...this.#current.values()].sort((a, b) => this.#layer(a) - this.#layer(b)).map((node) => ({
			id: node.id,
			type: node.type,
			x: node.x,
			y: node.y,
			label: node.label,
			ref: node.ref,
			opacity: node.opacity,
			exiting: node.exiting
		}));

		const links: VisibleLink[] = [];
		for (const link of this.#links.values()) {
			const source = this.#current.get(link.source);
			const target = this.#current.get(link.target);
			if (!source || !target) continue;
			links.push({
				key: link.key,
				type: link.type,
				source: link.source,
				target: link.target,
				x1: source.x,
				y1: source.y,
				x2: target.x,
				y2: target.y,
				opacity: Math.min(source.opacity, target.opacity)
			});
		}
		this.links = links;
	}

	#finish(): void {
		this.#simulation = null;

		for (const [id, node] of this.#current) {
			if (node.exiting) {
				this.#current.delete(id);
				continue;
			}
			node.x = node.sx = node.tx;
			node.y = node.sy = node.ty;
			node.vx = 0;
			node.vy = 0;
			node.total = 0;
			node.opacity = 1;
			node.released = true;
			node.anchor = null;
			node.delay = 0;
		}

		for (const [key, link] of this.#links) {
			if (!this.#current.has(link.source) || !this.#current.has(link.target)) this.#links.delete(key);
		}

		this.#publish();
	}
}
