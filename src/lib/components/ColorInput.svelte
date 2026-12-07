<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		value: string;
		caption?: string;
		ariaLabel?: string;
		disabled?: boolean;
		onchange?: (val: string) => void;
	}

	let {
		value = $bindable('#0b0b0d'),
		caption = '',
		ariaLabel = 'Pick color',
		disabled = false,
		onchange
	}: Props = $props();

	type ColorFormat = 'hex' | 'rgb' | 'rgba';

	const DEFAULT_SWATCHES = [
		'#ef4444',
		'#f97316',
		'#facc15',
		'#4ade80',
		'#2dd4bf',
		'#3b82f6',
		'#6366f1',
		'#ec4899',
		'#f43f5e',
		'#d946ef',
		'#a855f7',
		'#0ea5e9',
		'#10b981',
		'#84cc16'
	];

	const STORAGE_KEY = 'open-qrstudio-saved-colors';

	let open = $state(false);
	let format = $state<ColorFormat>('hex');
	let textInput = $state(value);
	let invalid = $state(false);
	let savedColors = $state<string[]>([...DEFAULT_SWATCHES]);

	let hue = $state(243);
	let sat = $state(75);
	let val = $state(90);
	let alpha = $state(1);

	let rootEl: HTMLDivElement | undefined = $state();
	let svPadEl: HTMLDivElement | undefined = $state();
	let draggingSv = false;

	onMount(() => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed) && parsed.length > 0) {
					savedColors = parsed;
				}
			}
		} catch {
			// ignore storage errors
		}
	});

	function clampByte(n: number): number {
		return Math.max(0, Math.min(255, Math.round(n)));
	}

	function toHexByte(n: number): string {
		return clampByte(n).toString(16).padStart(2, '0');
	}

	function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
		r /= 255;
		g /= 255;
		b /= 255;
		const max = Math.max(r, g, b);
		const min = Math.min(r, g, b);
		const d = max - min;
		let h = 0;
		const s = max === 0 ? 0 : d / max;
		const v = max;

		if (d !== 0) {
			if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
			else if (max === g) h = (b - r) / d + 2;
			else h = (r - g) / d + 4;
			h /= 6;
		}
		return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(v * 100) };
	}

	function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
		const hh = ((h % 360) + 360) % 360;
		const ss = Math.max(0, Math.min(100, s)) / 100;
		const vv = Math.max(0, Math.min(100, v)) / 100;
		const c = vv * ss;
		const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
		const m = vv - c;
		let r = 0;
		let g = 0;
		let b = 0;

		if (hh < 60) [r, g, b] = [c, x, 0];
		else if (hh < 120) [r, g, b] = [x, c, 0];
		else if (hh < 180) [r, g, b] = [0, c, x];
		else if (hh < 240) [r, g, b] = [0, x, c];
		else if (hh < 300) [r, g, b] = [x, 0, c];
		else [r, g, b] = [c, 0, x];

		return {
			r: clampByte((r + m) * 255),
			g: clampByte((g + m) * 255),
			b: clampByte((b + m) * 255)
		};
	}

	function parseColor(raw: string): { r: number; g: number; b: number; a: number; normalized: string } | null {
		const s = raw.trim();
		if (!s) return null;

		const hexMatch = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
		if (hexMatch) {
			let hex = hexMatch[1].toLowerCase();
			if (hex.length === 3) {
				hex = hex
					.split('')
					.map((c) => c + c)
					.join('');
			}
			const r = parseInt(hex.slice(0, 2), 16);
			const g = parseInt(hex.slice(2, 4), 16);
			const b = parseInt(hex.slice(4, 6), 16);
			const a = hex.length === 8 ? +(parseInt(hex.slice(6, 8), 16) / 255).toFixed(2) : 1;
			return {
				r,
				g,
				b,
				a,
				normalized: a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `#${hex.slice(0, 6)}`
			};
		}

		const rgbMatch = s.match(
			/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/i
		);
		if (rgbMatch) {
			const r = clampByte(Number(rgbMatch[1]));
			const g = clampByte(Number(rgbMatch[2]));
			const b = clampByte(Number(rgbMatch[3]));
			const a = rgbMatch[4] !== undefined ? Math.max(0, Math.min(1, +Number(rgbMatch[4]).toFixed(2))) : 1;
			return {
				r,
				g,
				b,
				a,
				normalized: a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`
			};
		}

		const bareMatch = s.match(/^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/);
		if (bareMatch) {
			const r = clampByte(Number(bareMatch[1]));
			const g = clampByte(Number(bareMatch[2]));
			const b = clampByte(Number(bareMatch[3]));
			return { r, g, b, a: 1, normalized: `rgb(${r}, ${g}, ${b})` };
		}

		return null;
	}

	function formatColor(r: number, g: number, b: number, a: number, fmt: ColorFormat): string {
		if (fmt === 'rgba' || a < 1) {
			return `rgba(${r}, ${g}, ${b}, ${+a.toFixed(2)})`;
		}
		if (fmt === 'rgb') {
			return `rgb(${r}, ${g}, ${b})`;
		}
		return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
	}

	$effect(() => {
		textInput = value;
		invalid = false;
		const parsed = parseColor(value);
		if (parsed && !draggingSv) {
			const hsv = rgbToHsv(parsed.r, parsed.g, parsed.b);
			hue = hsv.h;
			sat = hsv.s;
			val = hsv.v;
			alpha = parsed.a;
		}
	});

	function emitFromHsv(nextH = hue, nextS = sat, nextV = val, nextA = alpha) {
		const { r, g, b } = hsvToRgb(nextH, nextS, nextV);
		const formatted = formatColor(r, g, b, nextA, format);
		value = formatted;
		textInput = formatted;
		invalid = false;
		onchange?.(formatted);
	}

	function updateSvFromPointer(e: PointerEvent) {
		if (!svPadEl) return;
		const rect = svPadEl.getBoundingClientRect();
		const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
		const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
		sat = Math.round(x * 100);
		val = Math.round((1 - y) * 100);
		emitFromHsv(hue, sat, val, alpha);
	}

	function handleSvPointerDown(e: PointerEvent) {
		if (disabled) return;
		draggingSv = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		updateSvFromPointer(e);
	}

	function handleSvPointerMove(e: PointerEvent) {
		if (!draggingSv) return;
		updateSvFromPointer(e);
	}

	function handleSvPointerUp() {
		draggingSv = false;
	}

	function handleTextInput(e: Event & { currentTarget: HTMLInputElement }) {
		const raw = e.currentTarget.value;
		textInput = raw;
		const parsed = parseColor(raw);
		if (parsed) {
			invalid = false;
			value = parsed.normalized;
			onchange?.(parsed.normalized);
		} else {
			invalid = true;
		}
	}

	function handleTextBlur() {
		textInput = value;
		invalid = false;
	}

	function handleAddSavedColor() {
		const current = value;
		if (!savedColors.includes(current)) {
			savedColors = [current, ...savedColors].slice(0, 14);
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify(savedColors));
			} catch {
				// ignore
			}
		}
	}

	function selectSwatch(c: string) {
		const parsed = parseColor(c);
		if (!parsed) return;
		const hsv = rgbToHsv(parsed.r, parsed.g, parsed.b);
		hue = hsv.h;
		sat = hsv.s;
		val = hsv.v;
		alpha = parsed.a;
		emitFromHsv(hue, sat, val, alpha);
	}

	function handleWindowPointerDown(e: PointerEvent) {
		if (!open || !rootEl) return;
		if (!rootEl.contains(e.target as Node)) {
			open = false;
		}
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if (open && e.key === 'Escape') {
			open = false;
		}
	}

	let pureHueHex = $derived(() => {
		const { r, g, b } = hsvToRgb(hue, 100, 100);
		return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
	});

	let currentRgb = $derived(hsvToRgb(hue, sat, val));
</script>

<svelte:window onpointerdown={handleWindowPointerDown} onkeydown={handleWindowKeydown} />

<div class="relative" bind:this={rootEl}>
	<div class="cf" class:off={disabled} class:ring-1={invalid} class:ring-red-400={invalid}>
		<button
			type="button"
			class="w-7 h-7 rounded-lg border border-white/15 shrink-0 cursor-pointer relative overflow-hidden"
			style="background-color: {value};"
			aria-label={ariaLabel}
			title="Open color picker"
			{disabled}
			onclick={() => (open = !open)}
		></button>
		<div class="min-w-0 flex-1">
			<input
				type="text"
				class="w-full bg-transparent text-[13px] mono text-white outline-none placeholder:text-white/30"
				value={textInput}
				aria-label={`${ariaLabel} (HEX, RGB, or RGBA)`}
				placeholder="#0b0b0d / rgb() / rgba()"
				{disabled}
				oninput={handleTextInput}
				onblur={handleTextBlur}
			/>
			{#if caption}
				<span class="cap block leading-tight">{caption}</span>
			{/if}
		</div>
	</div>

	{#if open && !disabled}
		<div
			class="absolute left-0 top-full mt-2 z-50 w-[268px] rounded-2xl bg-[#141519] border border-white/15 shadow-2xl p-3.5 space-y-3"
			role="dialog"
			aria-label={ariaLabel}
		>
			<!-- 2D Saturation / Value Pad -->
			<div
				bind:this={svPadEl}
				class="relative w-full h-36 rounded-xl overflow-hidden cursor-crosshair select-none touch-none"
				style="background-color: {pureHueHex()};"
				onpointerdown={handleSvPointerDown}
				onpointermove={handleSvPointerMove}
				onpointerup={handleSvPointerUp}
			>
				<div class="absolute inset-0" style="background: linear-gradient(to right, #fff, transparent);"></div>
				<div class="absolute inset-0" style="background: linear-gradient(to top, #000, transparent);"></div>
				<div
					class="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md pointer-events-none"
					style="left: {sat}%; top: {100 - val}%; background-color: rgb({currentRgb.r}, {currentRgb.g}, {currentRgb.b});"
				></div>
			</div>

			<!-- Hue Slider -->
			<input
				type="range"
				min="0"
				max="360"
				value={hue}
				aria-label="Hue"
				class="w-full h-2.5 rounded-full appearance-none cursor-pointer"
				style="background: linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%);"
				oninput={(e) => {
					hue = Number(e.currentTarget.value);
					emitFromHsv(hue, sat, val, alpha);
				}}
			/>

			<!-- Alpha Slider -->
			<input
				type="range"
				min="0"
				max="100"
				value={Math.round(alpha * 100)}
				aria-label="Opacity"
				class="w-full h-2.5 rounded-full appearance-none cursor-pointer"
				style="background: linear-gradient(to right, transparent, rgb({currentRgb.r}, {currentRgb.g}, {currentRgb.b})), repeating-conic-gradient(#2a2c34 0% 25%, #1b1c22 0% 50%) 50% / 10px 10px;"
				oninput={(e) => {
					alpha = Number(e.currentTarget.value) / 100;
					emitFromHsv(hue, sat, val, alpha);
				}}
			/>

			<!-- Format, Value & Alpha % -->
			<div class="grid grid-cols-[68px_1fr_54px] gap-1.5 items-center">
				<select
					class="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white outline-none"
					bind:value={format}
					onchange={() => emitFromHsv(hue, sat, val, alpha)}
					aria-label="Color format"
				>
					<option value="hex" class="bg-[#141519]">Hex</option>
					<option value="rgb" class="bg-[#141519]">RGB</option>
					<option value="rgba" class="bg-[#141519]">RGBA</option>
				</select>
				<input
					type="text"
					class="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-[12px] mono text-white outline-none min-w-0"
					value={textInput}
					aria-label="Color value"
					oninput={handleTextInput}
					onblur={handleTextBlur}
				/>
				<div class="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-[12px] mono text-white/80 text-center">
					{Math.round(alpha * 100)}%
				</div>
			</div>

			<!-- Saved Colors -->
			<div class="pt-1 border-t border-white/10 space-y-2">
				<div class="flex items-center justify-between text-[11px]">
					<span class="text-white/60 font-medium">Saved colors:</span>
					<button
						type="button"
						class="text-white/70 hover:text-white cursor-pointer"
						onclick={handleAddSavedColor}
					>
						+ Add
					</button>
				</div>
				<div class="grid grid-cols-7 gap-2">
					{#each savedColors as swatch (swatch)}
						<button
							type="button"
							class="w-6 h-6 rounded-full border border-white/15 cursor-pointer transition-transform hover:scale-110"
							class:ring-2={value.toLowerCase() === swatch.toLowerCase()}
							class:ring-white={value.toLowerCase() === swatch.toLowerCase()}
							style="background-color: {swatch};"
							aria-label={`Select color ${swatch}`}
							onclick={() => selectSwatch(swatch)}
						></button>
					{/each}
				</div>
			</div>
		</div>
	{/if}
</div>
