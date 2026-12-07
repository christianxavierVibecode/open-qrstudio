function toHex(r: number, g: number, b: number): string {
	return (
		'#' +
		[r, g, b]
			.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
			.join('')
	);
}

function luminance(r: number, g: number, b: number): number {
	return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function saturation(r: number, g: number, b: number): number {
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	if (max === 0) return 0;
	return (max - min) / max;
}

export interface ExtractedQrColors {
	fg: string;
	frame: string;
	eye: string;
}

export function extractColorsFromImage(src: string): Promise<ExtractedQrColors | null> {
	return new Promise((resolve) => {
		const img = new Image();
		img.crossOrigin = 'anonymous';
		img.onload = () => {
			try {
				const size = 48;
				const canvas = document.createElement('canvas');
				canvas.width = size;
				canvas.height = size;
				const ctx = canvas.getContext('2d');
				if (!ctx) {
					resolve(null);
					return;
				}
				ctx.drawImage(img, 0, 0, size, size);
				const { data } = ctx.getImageData(0, 0, size, size);

				const buckets = new Map<
					string,
					{ r: number; g: number; b: number; count: number; sat: number; lum: number }
				>();

				for (let i = 0; i < data.length; i += 4) {
					const a = data[i + 3];
					if (a < 128) continue;
					const r = data[i];
					const g = data[i + 1];
					const b = data[i + 2];
					const lum = luminance(r, g, b);
					if (lum > 0.92) continue; // skip near-white background

					// Quantize to 24-step buckets to group similar colors
					const qr = Math.round(r / 24) * 24;
					const qg = Math.round(g / 24) * 24;
					const qb = Math.round(b / 24) * 24;
					const key = `${qr},${qg},${qb}`;
					const existing = buckets.get(key);
					if (existing) {
						existing.r += r;
						existing.g += g;
						existing.b += b;
						existing.count += 1;
					} else {
						buckets.set(key, {
							r,
							g,
							b,
							count: 1,
							sat: saturation(r, g, b),
							lum
						});
					}
				}

				if (buckets.size === 0) {
					resolve(null);
					return;
				}

				const colors = [...buckets.values()].map((b) => {
					const r = b.r / b.count;
					const g = b.g / b.count;
					const bVal = b.b / b.count;
					return {
						r,
						g,
						b: bVal,
						count: b.count,
						sat: saturation(r, g, bVal),
						lum: luminance(r, g, bVal)
					};
				});

				// Pick vibrant/accent color for finder frame/eye
				const byAccent = [...colors].sort(
					(a, b) => b.sat * Math.sqrt(b.count) - a.sat * Math.sqrt(a.count)
				);
				const accent = byAccent[0];

				// Pick dark, high-contrast color for QR dots (fg)
				const darkCandidates = colors.filter((c) => c.lum < 0.55);
				const fgColor =
					darkCandidates.length > 0
						? darkCandidates.sort((a, b) => b.count - a.count)[0]
						: {
								r: accent.r * 0.35,
								g: accent.g * 0.35,
								b: accent.b * 0.35
							};

				const fg = toHex(fgColor.r, fgColor.g, fgColor.b);
				const frame = toHex(accent.r, accent.g, accent.b);
				const eye =
					colors.length > 1 && byAccent[1].sat > 0.25
						? toHex(byAccent[1].r, byAccent[1].g, byAccent[1].b)
						: fg;

				resolve({ fg, frame, eye });
			} catch {
				resolve(null);
			}
		};
		img.onerror = () => resolve(null);
		img.src = src;
	});
}
