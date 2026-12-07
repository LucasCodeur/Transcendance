import type { Attachment } from 'svelte/attachments';

type LongPressOptions = { duration?: number; threshold?: number };

export function longPress(
	onLongPress: (position: { x: number; y: number }) => void,
	{ duration = 100, threshold = 2 }: LongPressOptions = {}
): Attachment<Element>
{
	return (element) =>
	{
		let timer: ReturnType<typeof setTimeout> | undefined;
		let start: { x: number; y: number } | null = null;
		let fired = false;

		const cancel = () =>
		{
			clearTimeout(timer);
			timer = undefined;
			start = null;
		};

		const onDown = (e: Event) =>
		{
			const pe = e as PointerEvent;
			if (pe.button !== 0)
				return;
			fired = false;
			start = { x: pe.clientX, y: pe.clientY };
			timer = setTimeout(() => {
				fired = true;
				onLongPress(start!);
				cancel();
			}, duration);
		};

		const onMove = (e: Event) =>
		{
			const pe = e as PointerEvent;
			if (start && Math.hypot(pe.clientX - start.x, pe.clientY - start.y) > threshold)
				cancel();
		};

		const onClick = (e: Event) =>
		{
			if (!fired)
				return;
			e.stopPropagation();
			e.preventDefault();
			fired = false;
		};

		const onContextMenu = (e: Event) =>
		{
			if (start || fired)
				e.preventDefault();
		};

		element.addEventListener('pointerdown', onDown);
		element.addEventListener('pointermove', onMove);
		element.addEventListener('pointerup', cancel);
		element.addEventListener('pointerleave', cancel);
		element.addEventListener('pointercancel', cancel);
		element.addEventListener('click', onClick, true);
		element.addEventListener('contextmenu', onContextMenu);

		return () =>
		{
			cancel();
			element.removeEventListener('pointerdown', onDown);
			element.removeEventListener('pointermove', onMove);
			element.removeEventListener('pointerup', cancel);
			element.removeEventListener('pointerleave', cancel);
			element.removeEventListener('pointercancel', cancel);
			element.removeEventListener('click', onClick, true);
			element.removeEventListener('contextmenu', onContextMenu);
		};
	};
}
