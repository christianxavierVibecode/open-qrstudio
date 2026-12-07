import qrcode from 'qrcode-generator';

if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) {
	qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
}

export type QrStyle = 'square' | 'liquid' | 'dots' | 'small' | 'diamond' | 'classy';
export type FinderShape = 'square' | 'rounded' | 'circle';
export type LogoShape = 'circle' | 'rounded' | 'square';
export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface FinderColor {
	frame: string;
	eye: string;
}

export interface QrLogoOptions {
	src: string;
	size: number;
	shape: LogoShape;
	plate: boolean;
}

export interface QrBuildOptions {
	text: string;
	ecl: ErrorCorrectionLevel;
	style: QrStyle;
	fg: string;
	bg: string;
	transparent: boolean;
	margin: number;
	finderShape: FinderShape;
	finders: [FinderColor, FinderColor, FinderColor];
	logo: QrLogoOptions | null;
	px?: number;
}

export const DEFAULT_LOGO =
	'data:image/svg+xml;utf8,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#ff6363"/><path d="M56 14 30 54h18l-4 32 26-40H52z" fill="#fff"/></svg>'
	);

export const STYLES: { id: QrStyle; name: string }[] = [
	{ id: 'square', name: 'Kotak' },
	{ id: 'liquid', name: 'Cair' },
	{ id: 'dots', name: 'Titik' },
	{ id: 'small', name: 'Titik kecil' },
	{ id: 'diamond', name: 'Berlian' },
	{ id: 'classy', name: 'Classy' }
];

export const FINDERS = [
	{ n: 'Kiri atas' },
	{ n: 'Kanan atas' },
	{ n: 'Kiri bawah' }
];

export const PRESETS = [
	{ n: 'Mono', fg: '#0b0b0d', frame: '#0b0b0d', eye: '#0b0b0d', dot: '#0b0b0d' },
	{ n: 'Koral', fg: '#111214', frame: '#ff6363', eye: '#111214', dot: '#ff6363' },
	{ n: 'Samudra', fg: '#0b1f4d', frame: '#143ca3', eye: '#0b1f4d', dot: '#143ca3' },
	{ n: 'Hutan', fg: '#0b3d2e', frame: '#14804a', eye: '#0b3d2e', dot: '#14804a' },
	{ n: 'Kurir', fg: '#4d148c', frame: '#4d148c', eye: '#ff6600', dot: '#ff6600' },
	{ n: 'Sunset', fg: '#1f1235', frame: '#e85d04', eye: '#ffba08', dot: '#e85d04' },
	{ n: 'Neon', fg: '#0f172a', frame: '#06b6d4', eye: '#ec4899', dot: '#06b6d4' },
	{ n: 'Matcha', fg: '#1b4332', frame: '#2d6a4f', eye: '#52b788', dot: '#2d6a4f' },
	{ n: 'Berry', fg: '#3c096c', frame: '#7b2cbf', eye: '#9d4edd', dot: '#7b2cbf' },
	{ n: 'Kopi', fg: '#3d2314', frame: '#6f4e37', eye: '#a47148', dot: '#6f4e37' },
	{ n: 'Crimson', fg: '#2b090c', frame: '#b91c1c', eye: '#ef4444', dot: '#b91c1c' },
	{ n: 'Midnight', fg: '#0f172a', frame: '#3b82f6', eye: '#6366f1', dot: '#3b82f6' }
];

const f2 = (v: number) => +v.toFixed(2);

export function normalizeUrl(raw: string): string {
	const t = raw.trim();
	if (!t) return '';
	if (/^[a-z][a-z0-9+.\-]*:/i.test(t)) return t;
	if (!/\s/.test(t) && /^[^\s/]+\.[^\s/]{2,}(\/.*)?$/.test(t)) return 'https://' + t;
	return t;
}

function lum(hex: string): number {
	const n = parseInt(hex.slice(1), 16);
	const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
		v /= 255;
		return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
	});
	return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a: string, b: string): number {
	const l1 = lum(a);
	const l2 = lum(b);
	return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function rr(x0: number, y0: number, x1: number, y1: number, a: number, b: number, c: number, d: number): string {
	let p = 'M' + f2(x0 + a) + ' ' + f2(y0) + 'H' + f2(x1 - b);
	if (b) p += 'A' + b + ' ' + b + ' 0 0 1 ' + f2(x1) + ' ' + f2(y0 + b);
	p += 'V' + f2(y1 - c);
	if (c) p += 'A' + c + ' ' + c + ' 0 0 1 ' + f2(x1 - c) + ' ' + f2(y1);
	p += 'H' + f2(x0 + d);
	if (d) p += 'A' + d + ' ' + d + ' 0 0 1 ' + f2(x0) + ' ' + f2(y1 - d);
	p += 'V' + f2(y0 + a);
	if (a) p += 'A' + a + ' ' + a + ' 0 0 1 ' + f2(x0 + a) + ' ' + f2(y0);
	return p + 'Z';
}

function circ(cx: number, cy: number, r: number): string {
	return (
		'M' +
		f2(cx - r) +
		' ' +
		f2(cy) +
		'a' +
		f2(r) +
		' ' +
		f2(r) +
		' 0 1 0 ' +
		f2(2 * r) +
		' 0a' +
		f2(r) +
		' ' +
		f2(r) +
		' 0 1 0 ' +
		f2(-2 * r) +
		' 0Z'
	);
}

export function buildQR(o: QrBuildOptions): string {
	const qr = qrcode(0, o.ecl);
	qr.addData(o.text);
	qr.make();

	const n = qr.getModuleCount();
	const S = 10;
	const m = o.margin;
	const T = (n + 2 * m) * S;
	const off = m * S;
	const logoOn = !!o.logo;
	const mid = n / 2;
	const L = o.logo ? o.logo.size * n : 0;
	const plateHalf = L / 2 + 0.7;

	const inLogo = (r: number, c: number) => {
		if (!o.logo) return false;
		const dx = c + 0.5 - mid;
		const dy = r + 0.5 - mid;
		const lim = plateHalf + 0.5;
		return o.logo.shape === 'circle' ? Math.hypot(dx, dy) < lim : Math.max(Math.abs(dx), Math.abs(dy)) < lim;
	};

	const fz = (r: number, c: number) =>
		(r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

	const dark = (r: number, c: number) =>
		r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c) && !fz(r, c) && !inLogo(r, c);

	let d = '';
	const R = S / 2;
	const e = 0.2;
	for (let r = 0; r < n; r++) {
		for (let c = 0; c < n; c++) {
			if (!dark(r, c)) continue;
			const x = off + c * S;
			const y = off + r * S;
			const up = dark(r - 1, c);
			const dn = dark(r + 1, c);
			const lf = dark(r, c - 1);
			const rt = dark(r, c + 1);
			switch (o.style) {
				case 'dots':
					d += circ(x + R, y + R, S * 0.46);
					break;
				case 'small':
					d += circ(x + R, y + R, S * 0.3);
					break;
				case 'diamond': {
					const h = S * 0.54;
					const cx = x + R;
					const cy = y + R;
					d +=
						'M' +
						f2(cx) +
						' ' +
						f2(cy - h) +
						'L' +
						f2(cx + h) +
						' ' +
						f2(cy) +
						'L' +
						f2(cx) +
						' ' +
						f2(cy + h) +
						'L' +
						f2(cx - h) +
						' ' +
						f2(cy) +
						'Z';
					break;
				}
				case 'liquid':
					d += rr(
						x - (lf ? e : 0),
						y - (up ? e : 0),
						x + S + (rt ? e : 0),
						y + S + (dn ? e : 0),
						!up && !lf ? R : 0,
						!up && !rt ? R : 0,
						!dn && !rt ? R : 0,
						!dn && !lf ? R : 0
					);
					break;
				case 'classy':
					d += rr(
						x - (lf ? e : 0),
						y - (up ? e : 0),
						x + S + (rt ? e : 0),
						y + S + (dn ? e : 0),
						!up && !lf ? R : 0,
						0,
						!dn && !rt ? R : 0,
						0
					);
					break;
				default:
					d += rr(x - (lf ? e : 0), y - (up ? e : 0), x + S + (rt ? e : 0), y + S + (dn ? e : 0), 0, 0, 0, 0);
			}
		}
	}

	// Kotak sudut
	const pos: [number, number][] = [
		[0, 0],
		[0, n - 7],
		[n - 7, 0]
	];
	let fin = '';
	pos.forEach((p, i) => {
		const X = off + p[1] * S;
		const Y = off + p[0] * S;
		const col = o.finders[i];
		if (o.finderShape === 'circle') {
			fin += '<circle cx="' + (X + 35) + '" cy="' + (Y + 35) + '" r="30" fill="none" stroke="' + col.frame + '" stroke-width="10"/>';
			fin += '<circle cx="' + (X + 35) + '" cy="' + (Y + 35) + '" r="15" fill="' + col.eye + '"/>';
		} else {
			const rx = o.finderShape === 'rounded' ? 17 : 0;
			const ry = o.finderShape === 'rounded' ? 9 : 0;
			fin += '<rect x="' + (X + 5) + '" y="' + (Y + 5) + '" width="60" height="60" rx="' + rx + '" fill="none" stroke="' + col.frame + '" stroke-width="10"/>';
			fin += '<rect x="' + (X + 20) + '" y="' + (Y + 20) + '" width="30" height="30" rx="' + ry + '" fill="' + col.eye + '"/>';
		}
	});

	// Logo
	let logo = '';
	if (logoOn && o.logo) {
		const cx = off + mid * S;
		const cy = cx;
		const box = L * S;
		const ph = plateHalf * S;
		if (o.logo.plate) {
			const pc = o.transparent ? '#ffffff' : o.bg;
			if (o.logo.shape === 'circle') {
				logo += '<circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(ph) + '" fill="' + pc + '"/>';
			} else {
				logo +=
					'<rect x="' +
					f2(cx - ph) +
					'" y="' +
					f2(cy - ph) +
					'" width="' +
					f2(2 * ph) +
					'" height="' +
					f2(2 * ph) +
					'" rx="' +
					(o.logo.shape === 'rounded' ? f2(ph * 0.3) : 0) +
					'" fill="' +
					pc +
					'"/>';
			}
		}
		let clip = '';
		if (o.logo.shape === 'circle') {
			clip = '<circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(box / 2) + '"/>';
		} else if (o.logo.shape === 'rounded') {
			clip =
				'<rect x="' +
				f2(cx - box / 2) +
				'" y="' +
				f2(cy - box / 2) +
				'" width="' +
				f2(box) +
				'" height="' +
				f2(box) +
				'" rx="' +
				f2(box * 0.22) +
				'"/>';
		} else {
			clip =
				'<rect x="' +
				f2(cx - box / 2) +
				'" y="' +
				f2(cy - box / 2) +
				'" width="' +
				f2(box) +
				'" height="' +
				f2(box) +
				'"/>';
		}
		logo += '<clipPath id="lclip">' + clip + '</clipPath>';
		logo +=
			'<image x="' +
			f2(cx - box / 2) +
			'" y="' +
			f2(cy - box / 2) +
			'" width="' +
			f2(box) +
			'" height="' +
			f2(box) +
			'" preserveAspectRatio="xMidYMid slice" clip-path="url(#lclip)" href="' +
			o.logo.src +
			'" xlink:href="' +
			o.logo.src +
			'"/>';
	}

	const dim = o.px ? ' width="' + o.px + '" height="' + o.px + '"' : '';
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' +
		T +
		' ' +
		T +
		'"' +
		dim +
		' shape-rendering="geometricPrecision">' +
		(o.transparent ? '' : '<rect width="' + T + '" height="' + T + '" fill="' + o.bg + '"/>') +
		'<path d="' +
		d +
		'" fill="' +
		o.fg +
		'"/>' +
		fin +
		logo +
		'</svg>'
	);
}
