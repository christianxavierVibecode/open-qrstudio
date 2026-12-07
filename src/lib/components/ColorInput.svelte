<script lang="ts">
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
		ariaLabel = 'Pilih warna',
		disabled = false,
		onchange
	}: Props = $props();

	let textInput = $state(value);
	let invalid = $state(false);

	$effect(() => {
		textInput = value;
		invalid = false;
	});

	function clampByte(n: number): number {
		return Math.max(0, Math.min(255, Math.round(n)));
	}

	function toHexByte(n: number): string {
		return clampByte(n).toString(16).padStart(2, '0');
	}

	/**
	 * Parses HEX (#rgb, #rrggbb, #rrggbbaa), rgb(r,g,b), rgba(r,g,b,a), or "r, g, b".
	 * Returns { normalized, hex6 } or null if invalid.
	 */
	function parseColor(raw: string): { normalized: string; hex6: string } | null {
		const s = raw.trim();
		if (!s) return null;

		// HEX: #rgb, #rrggbb, #rrggbbaa (with or without #)
		const hexMatch = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
		if (hexMatch) {
			let hex = hexMatch[1].toLowerCase();
			if (hex.length === 3) {
				hex = hex
					.split('')
					.map((c) => c + c)
					.join('');
			}
			const hex6 = `#${hex.slice(0, 6)}`;
			if (hex.length === 8) {
				const alpha = parseInt(hex.slice(6, 8), 16) / 255;
				const r = parseInt(hex.slice(0, 2), 16);
				const g = parseInt(hex.slice(2, 4), 16);
				const b = parseInt(hex.slice(4, 6), 16);
				return {
					normalized: `rgba(${r}, ${g}, ${b}, ${+alpha.toFixed(2)})`,
					hex6
				};
			}
			return { normalized: `#${hex}`, hex6 };
		}

		// rgb(r, g, b) or rgba(r, g, b, a)
		const rgbMatch = s.match(
			/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/i
		);
		if (rgbMatch) {
			const r = clampByte(Number(rgbMatch[1]));
			const g = clampByte(Number(rgbMatch[2]));
			const b = clampByte(Number(rgbMatch[3]));
			const hex6 = `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
			if (rgbMatch[4] !== undefined) {
				const a = Math.max(0, Math.min(1, Number(rgbMatch[4])));
				return {
					normalized: `rgba(${r}, ${g}, ${b}, ${+a.toFixed(2)})`,
					hex6
				};
			}
			return {
				normalized: `rgb(${r}, ${g}, ${b})`,
				hex6
			};
		}

		// Bare "r, g, b"
		const bareMatch = s.match(/^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/);
		if (bareMatch) {
			const r = clampByte(Number(bareMatch[1]));
			const g = clampByte(Number(bareMatch[2]));
			const b = clampByte(Number(bareMatch[3]));
			const hex6 = `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
			return {
				normalized: `rgb(${r}, ${g}, ${b})`,
				hex6
			};
		}

		return null;
	}

	let parsedHex6 = $derived(parseColor(value)?.hex6 ?? '#0b0b0d');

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
		if (invalid) {
			textInput = value;
			invalid = false;
		} else {
			textInput = value;
		}
	}

	function handlePickerInput(e: Event & { currentTarget: HTMLInputElement }) {
		const hex = e.currentTarget.value;
		// Preserve alpha if current value is rgba(...)
		const rgbaMatch = value.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([^)]+)\)/i);
		if (rgbaMatch) {
			const r = parseInt(hex.slice(1, 3), 16);
			const g = parseInt(hex.slice(3, 5), 16);
			const b = parseInt(hex.slice(5, 7), 16);
			const next = `rgba(${r}, ${g}, ${b}, ${rgbaMatch[1].trim()})`;
			value = next;
			textInput = next;
			onchange?.(next);
		} else {
			value = hex;
			textInput = hex;
			onchange?.(hex);
		}
		invalid = false;
	}
</script>

<div class="cf" class:off={disabled} class:ring-1={invalid} class:ring-red-400={invalid}>
	<label class="relative shrink-0 cursor-pointer" title="Buka pemilih warna">
		<input
			type="color"
			value={parsedHex6}
			aria-label={ariaLabel}
			{disabled}
			oninput={handlePickerInput}
		/>
	</label>
	<div class="min-w-0 flex-1">
		<input
			type="text"
			class="w-full bg-transparent text-[13px] mono text-white outline-none placeholder:text-white/30"
			value={textInput}
			aria-label={`${ariaLabel} (HEX, RGB, atau RGBA)`}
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
