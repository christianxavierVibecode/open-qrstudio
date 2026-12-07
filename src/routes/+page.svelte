<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import Typewriter from 'svelte-typewriter';
	import ColorInput from '../lib/components/ColorInput.svelte';
	import Footer from '../lib/components/Footer.svelte';
	import { clearQrState, loadQrState, saveQrState } from '../lib/autosave';
	import { extractColorsFromImage } from '../lib/color-extract';
	import {
		clearCachedFavicons,
		deleteCachedFavicon,
		downloadAndCacheFavicon,
		listCachedFavicons,
		type FaviconRecord
	} from '../lib/favicon';
	import {
		buildQR,
		contrast,
		DEFAULT_LOGO,
		FINDERS,
		normalizeUrl,
		PRESETS,
		STYLES,
		type ErrorCorrectionLevel,
		type FinderColor,
		type FinderShape,
		type LogoShape,
		type QrBuildOptions,
		type QrStyle
	} from '../lib/qr';

	let url = $state('');
	let style = $state<QrStyle>('liquid');
	let finderShape = $state<FinderShape>('rounded');
	let fg = $state('#0b0b0d');
	let bg = $state('#ffffff');
	let transparent = $state(false);
	let sync = $state(true);
	let finders = $state<[FinderColor, FinderColor, FinderColor]>([
		{ frame: '#0b0b0d', eye: '#ff6363' },
		{ frame: '#0b0b0d', eye: '#ff6363' },
		{ frame: '#0b0b0d', eye: '#ff6363' }
	]);

	let logoOn = $state(true);
	let logoSrc = $state(DEFAULT_LOGO);
	let logoName = $state('Default icon');
	let logoSize = $state(22);
	let logoShape = $state<LogoShape>('circle');
	let plate = $state(true);

	let margin = $state(3);
	let ecl = $state<ErrorCorrectionLevel>('M');
	let exportSize = $state(2048);

	let dragOver = $state(false);
	let actionError = $state('');

	let faviconUrl = $state('');
	let faviconLoading = $state(false);
	let faviconError = $state('');
	let savedFavicons = $state<FaviconRecord[]>([]);
	let copied = $state(false);
	let copying = $state(false);
	let webpLoading = $state(false);
	let autoColorFromLogo = $state(true);
	let autosaveReady = $state(false);
	let showSavedToast = $state(false);

	onMount(async () => {
		try {
			savedFavicons = await listCachedFavicons();
		} catch {
			// IndexedDB unavailable
		}
		try {
			const saved = await loadQrState();
			if (saved) {
				url = saved.url;
				style = saved.style;
				finderShape = saved.finderShape;
				fg = saved.fg;
				bg = saved.bg;
				transparent = saved.transparent;
				sync = saved.sync;
				finders = saved.finders;
				logoOn = saved.logoOn;
				logoSrc = saved.logoSrc;
				logoName = saved.logoName;
				logoSize = saved.logoSize;
				logoShape = saved.logoShape;
				plate = saved.plate;
				autoColorFromLogo = saved.autoColorFromLogo;
				margin = saved.margin;
				ecl = saved.ecl;
				exportSize = saved.exportSize;
				showSavedToast = true;
				setTimeout(() => {
					showSavedToast = false;
				}, 5000);
			}
		} catch {
			// IndexedDB unavailable
		} finally {
			autosaveReady = true;
		}
	});

	let autosaveTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		if (!autosaveReady) return;
		const snapshot = {
			url,
			style,
			finderShape,
			fg,
			bg,
			transparent,
			sync,
			finders: $state.snapshot(finders),
			logoOn,
			logoSrc,
			logoName,
			logoSize,
			logoShape,
			plate,
			autoColorFromLogo,
			margin,
			ecl,
			exportSize
		};
		clearTimeout(autosaveTimer);
		autosaveTimer = setTimeout(() => {
			saveQrState(snapshot).catch(() => {});
		}, 300);
	});

	async function handleClearSavedData() {
		await clearQrState();
		url = '';
		style = 'liquid';
		finderShape = 'rounded';
		fg = '#0b0b0d';
		bg = '#ffffff';
		transparent = false;
		sync = true;
		finders = [
			{ frame: '#0b0b0d', eye: '#ff6363' },
			{ frame: '#0b0b0d', eye: '#ff6363' },
			{ frame: '#0b0b0d', eye: '#ff6363' }
		];
		logoOn = true;
		logoSrc = DEFAULT_LOGO;
		logoName = 'Default icon';
		logoSize = 22;
		logoShape = 'circle';
		plate = true;
		autoColorFromLogo = true;
		margin = 3;
		ecl = 'M';
		exportSize = 2048;
		showSavedToast = false;
	}

	let logoActive = $derived(logoOn && !!logoSrc);
	let effectiveEcl = $derived<ErrorCorrectionLevel>(logoActive ? 'H' : ecl);
	let effFinders = $derived<[FinderColor, FinderColor, FinderColor]>(
		sync ? [finders[0], finders[0], finders[0]] : finders
	);

	let normalizedText = $derived(normalizeUrl(url));
	let hasText = $derived(!!normalizedText);

	function buildOpts(text: string, px?: number): QrBuildOptions {
		return {
			text,
			ecl: effectiveEcl,
			style,
			fg,
			bg,
			transparent,
			margin,
			finderShape,
			finders: effFinders,
			logo: logoActive
				? {
						src: logoSrc,
						size: logoSize / 100,
						shape: logoShape,
						plate
					}
				: null,
			px
		};
	}

	let qrResult = $derived.by(() => {
		const shown = hasText ? normalizedText : 'https://qr.studio';
		try {
			const svg = buildQR(buildOpts(shown));
			return { svg, error: '' };
		} catch {
			return {
				svg: '',
				error: 'Teks terlalu panjang untuk dijadikan QR code. Persingkat link atau turunkan level koreksi error.'
			};
		}
	});

	let displayError = $derived(actionError || qrResult.error);

	let warnings = $derived.by(() => {
		const msgs: string[] = [];
		if (!hasText) msgs.push('Masukkan link di atas untuk membuat QR code Anda.');
		if (!transparent && contrast(fg, bg) < 3) {
			msgs.push('Kontras warna titik dan latar rendah — QR mungkin sulit dipindai.');
		}
		if (transparent) msgs.push('Latar transparan: pastikan QR ditempatkan di atas warna terang.');
		return msgs;
	});

	let styleThumbs = $derived(
		STYLES.map((s) => {
			try {
				return {
					...s,
					svg: buildQR({
						text: 'https://qr.studio/gaya',
						ecl: 'L',
						style: s.id,
						fg,
						bg: '#ffffff',
						transparent: false,
						margin: 1,
						finderShape,
						finders: effFinders,
						logo: null
					})
				};
			} catch {
				return { ...s, svg: '' };
			}
		})
	);

	function applyPreset(p: (typeof PRESETS)[number]) {
		fg = p.fg;
		finders = [
			{ frame: p.frame, eye: p.eye },
			{ frame: p.frame, eye: p.eye },
			{ frame: p.frame, eye: p.eye }
		];
		sync = true;
	}

	function toggleSync() {
		sync = !sync;
		if (sync) {
			finders = [
				{ ...finders[0] },
				{ ...finders[0] },
				{ ...finders[0] }
			];
		}
	}

	function saveBlob(blob: Blob, name: string) {
		const a = document.createElement('a');
		const u = URL.createObjectURL(blob);
		a.href = u;
		a.download = name;
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(u), 2000);
	}

	function slug(): string {
		try {
			const u = new URL(normalizedText);
			return (u.hostname || 'qr').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'qr';
		} catch {
			return 'qr';
		}
	}

	function downloadSvg() {
		if (!hasText) return;
		actionError = '';
		const svg = buildQR(buildOpts(normalizedText, 1024));
		saveBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'qr-' + slug() + '.svg');
	}

	function downloadPng() {
		if (!hasText) return;
		actionError = '';
		const size = exportSize;
		const svg = buildQR(buildOpts(normalizedText, size));
		const img = new Image();
		img.onload = () => {
			const cv = document.createElement('canvas');
			cv.width = cv.height = size;
			const ctx = cv.getContext('2d');
			if (!ctx) return;
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(img, 0, 0, size, size);
			cv.toBlob((b) => {
				if (b) saveBlob(b, 'qr-' + slug() + '-' + size + 'px.png');
			}, 'image/png');
		};
		img.onerror = () => {
			actionError = 'Gagal membuat PNG. Coba pilih resolusi lebih kecil atau gunakan SVG.';
		};
		img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
	}

	async function copyToClipboard() {
		if (!hasText || copying) return;
		actionError = '';
		copying = true;
		copied = false;
		const size = exportSize;
		const svg = buildQR(buildOpts(normalizedText, size));
		const img = new Image();
		img.onload = async () => {
			const cv = document.createElement('canvas');
			cv.width = cv.height = size;
			const ctx = cv.getContext('2d');
			if (!ctx) {
				copying = false;
				return;
			}
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(img, 0, 0, size, size);
			cv.toBlob(async (b) => {
				if (!b) {
					copying = false;
					return;
				}
				try {
					await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]);
					copying = false;
					copied = true;
					setTimeout(() => (copied = false), 2000);
				} catch {
					copying = false;
					actionError = 'Gagal menyalin ke clipboard. Pastikan izin clipboard diizinkan.';
				}
			}, 'image/png');
		};
		img.onerror = () => {
			copying = false;
			actionError = 'Gagal menyiapkan gambar untuk disalin.';
		};
		img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
	}

	async function downloadWebp() {
		if (!hasText || webpLoading) return;
		actionError = '';
		webpLoading = true;
		const size = exportSize;
		try {
			const svg = buildQR(buildOpts(normalizedText, size));
			const res = await fetch('/api/webp', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ svg, size })
			});
			if (!res.ok) {
				throw new Error('Gagal mengonversi ke WEBP.');
			}
			const blob = await res.blob();
			saveBlob(blob, 'qr-' + slug() + '-' + size + 'px.webp');
		} catch (err) {
			actionError = err instanceof Error ? err.message : 'Gagal mengunduh WEBP.';
		} finally {
			webpLoading = false;
		}
	}

	function handleGlobalKeydown(e: KeyboardEvent) {
		if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
			if (!hasText) return;
			e.preventDefault();
			copyToClipboard();
		}
	}

	async function applyAutoColors(src: string) {
		if (!autoColorFromLogo) return;
		const extracted = await extractColorsFromImage(src);
		if (!extracted) return;
		fg = extracted.fg;
		finders = [
			{ frame: extracted.frame, eye: extracted.eye },
			{ frame: extracted.frame, eye: extracted.eye },
			{ frame: extracted.frame, eye: extracted.eye }
		];
	}

	function loadLogo(file: File | undefined) {
		if (!file) return;
		actionError = '';
		if (!/^image\//.test(file.type)) {
			actionError = 'File harus berupa gambar (PNG, JPG, SVG, WEBP).';
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			actionError = 'Ukuran gambar maksimal 5 MB.';
			return;
		}
		const rd = new FileReader();
		rd.onload = () => {
			if (typeof rd.result === 'string') {
				logoSrc = rd.result;
				logoName = file.name;
				logoOn = true;
				applyAutoColors(rd.result);
			}
		};
		rd.readAsDataURL(file);
	}

	async function handleFetchFavicon() {
		const target = faviconUrl.trim() || url.trim();
		if (!target) {
			faviconError = 'Masukkan alamat website terlebih dahulu.';
			return;
		}
		faviconLoading = true;
		faviconError = '';
		try {
			const record = await downloadAndCacheFavicon(target);
			logoSrc = record.dataUrl;
			logoName = `Favicon: ${record.domain}`;
			logoOn = true;
			faviconUrl = record.domain;
			savedFavicons = await listCachedFavicons();
			applyAutoColors(record.dataUrl);
		} catch (err) {
			faviconError = err instanceof Error ? err.message : 'Gagal mengunduh favicon.';
		} finally {
			faviconLoading = false;
		}
	}

	function useSavedFavicon(record: FaviconRecord) {
		logoSrc = record.dataUrl;
		logoName = `Favicon: ${record.domain}`;
		logoOn = true;
		faviconError = '';
		applyAutoColors(record.dataUrl);
	}

	async function removeSavedFavicon(domain: string) {
		await deleteCachedFavicon(domain);
		savedFavicons = await listCachedFavicons();
	}

	async function handleClearFavicons() {
		await clearCachedFavicons();
		savedFavicons = [];
		if (logoName.startsWith('Favicon: ')) {
			logoSrc = DEFAULT_LOGO;
			logoName = 'Ikon bawaan';
		}
	}
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<!-- NAV -->
<header class="fixed top-4 inset-x-0 z-50 px-4 sm:px-6">
	<nav class="glass mx-auto max-w-[1200px] h-14 px-5 sm:px-6 flex items-center justify-between gap-4 rounded-2xl" aria-label="Main navigation">
		<a href="#top" class="flex items-center gap-2.5 shrink-0" aria-label="QR Studio">
			<img src="/favicon-32x32.png" alt="" width="20" height="20" class="w-5 h-5 rounded-sm" aria-hidden="true" />
			<span class="text-[14px] font-medium tracking-tight">QR Studio</span>
		</a>
		<div class="hidden md:flex items-center gap-8 text-[13px] font-medium text-ash">
			<a class="py-1.5 hover:text-white transition-colors" href="#gaya">Style</a>
			<a class="py-1.5 hover:text-white transition-colors" href="#warna">Colors</a>
			<a class="py-1.5 hover:text-white transition-colors" href="#logo">Logo</a>
			<a class="py-1.5 hover:text-white transition-colors" href="#lanjutan">Advanced</a>
		</div>
		<button class="btn" type="button" disabled={!hasText} onclick={downloadPng}>
			<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
			</svg>
			Download
		</button>
	</nav>
</header>

<div id="top" class="relative">
	<div class="hero-glow" aria-hidden="true"><i></i><i></i></div>

	<main class="relative mx-auto max-w-[1200px] px-4 sm:px-6 pb-20">
		<!-- HERO -->
		<section class="pt-32 sm:pt-40 text-center">
			<p class="eyebrow">QR Studio</p>
			<h1 class="mt-4 font-semibold tracking-tight text-white mx-auto min-h-[3.4em] sm:min-h-[2.3em]" style="font-size:clamp(34px,6.2vw,56px);line-height:1.12">
				<span class="block">Custom QR codes,</span>
				<span class="text-white/50 block min-h-[2.24em] sm:min-h-[1.12em]">
					<Typewriter mode="loop" interval={55} unwriteInterval={35} wordInterval={1800}>
						<span>built in seconds.</span>
						<span>100% privacy-first.</span>
						<span>free &amp; zero ads.</span>
						<span>tailored to your brand.</span>
						<span>exported in 4K HD.</span>
						<span>saved automatically.</span>
						<span>built in seconds.</span>
						<span>styled with your logo.</span>
						<span>colored to match your brand.</span>
						<span>generated in your browser.</span>
						<span>without tracking redirects.</span>
					</Typewriter>
				</span>
			</h1>
			<p class="mt-4 mx-auto max-w-[540px] text-white/60 text-[15px] sm:text-[16px] leading-relaxed">
				Tailor dot patterns, finder corners, and brand logos with live preview and instant browser-side export.
			</p>

			<div class="mx-auto mt-10 max-w-[720px] text-left">
				<label for="url" class="eyebrow block mb-2">Link or text</label>
				<input
					id="url"
					class="field"
					style="padding:14px 16px;font-size:16px;border-radius:12px"
					type="text"
					inputmode="url"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					placeholder="https://yourwebsite.com/page"
					bind:value={url}
					oninput={() => (actionError = '')}
				/>
				<p class="hint mono mt-2 break-all" style="min-height:18px">
					{hasText && normalizedText !== url.trim() ? 'Dikodekan sebagai: ' + normalizedText : ''}
				</p>
			</div>
		</section>

		<!-- APP -->
		<div class="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] items-start">
			<!-- PREVIEW -->
			<aside class="order-first lg:order-last lg:sticky lg:top-24">
				<div class="card">
					<div class="flex items-center justify-between mb-4">
						<span class="eyebrow">Pratinjau</span>
						<span class="badge mono">{qrResult.error ? '—' : hasText ? exportSize + ' px' : 'Contoh'}</span>
					</div>
					<div
						class="qr-wrap mx-auto"
						class:checker={transparent}
						style="max-width:420px;opacity:{hasText ? 1 : 0.35}"
					>
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						{@html qrResult.svg}
					</div>
					{#if displayError}
						<div class="err mt-4" role="alert">{displayError}</div>
					{/if}
					{#if warnings.length}
						<div class="warn mt-3">
							{#each warnings as msg, idx}
								{#if idx > 0}<br />{/if}
								{msg}
							{/each}
						</div>
					{/if}

					<div class="divider"></div>

					<div class="grid grid-cols-[1fr_auto] gap-3 items-end">
						<div>
							<label for="exportSize" class="eyebrow block mb-2">PNG Resolution</label>
							<select id="exportSize" class="select" bind:value={exportSize}>
								<option value={512}>512 × 512 px</option>
								<option value={1024}>1024 × 1024 px</option>
								<option value={2048}>2048 × 2048 px — HD</option>
								<option value={4096}>4096 × 4096 px — Print</option>
							</select>
						</div>
					</div>
					<div class="grid grid-cols-2 gap-3 mt-3">
						<button class="btn btn-lg" type="button" disabled={!hasText} onclick={downloadPng}>
							<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
							</svg>
							PNG
						</button>
						<button class="btn btn-dark btn-lg" type="button" disabled={!hasText} onclick={downloadSvg}>
							<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
							</svg>
							SVG vector
						</button>
					</div>
					<div class="grid grid-cols-2 gap-3 mt-3">
						<button
							class="btn btn-dark btn-lg"
							type="button"
							disabled={!hasText || copying}
							onclick={copyToClipboard}
							title="Salin QR ke Clipboard (Ctrl+Shift+C)"
						>
							<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<rect x="5" y="5" width="8" height="8" rx="1.5" />
								<path d="M3 11V3.5A1.5 1.5 0 0 1 4.5 2H11" />
							</svg>
							{copying ? 'Processing...' : copied ? 'Copied!' : 'Copy (Ctrl+Shift+C)'}
						</button>
						<button
							class="btn btn-dark btn-lg"
							type="button"
							disabled={!hasText || webpLoading}
							onclick={downloadWebp}
						>
							<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
							</svg>
							{webpLoading ? 'Processing...' : 'WEBP'}
						</button>
					</div>
				</div>
			</aside>

			<!-- CONTROLS -->
			<div class="space-y-6 min-w-0">
				<!-- GAYA -->
				<section id="gaya" class="card scroll-mt-24">
					<span class="eyebrow">01 — Style</span>
					<h2 class="card-title mt-2">Choose QR code style</h2>
					<div class="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6 gap-3 mt-5">
						{#each styleThumbs as s}
							<button
								type="button"
								class="tile"
								aria-pressed={style === s.id}
								onclick={() => (style = s.id)}
							>
								<span class="thumb">
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html s.svg}
								</span>
								<span>{s.name}</span>
							</button>
						{/each}
					</div>

					<div class="mt-6">
						<span class="eyebrow block mb-2">Corner finder shape</span>
						<div class="seg" role="group" aria-label="Corner finder shape">
							<button type="button" aria-pressed={finderShape === 'square'} onclick={() => (finderShape = 'square')}>Square</button>
							<button type="button" aria-pressed={finderShape === 'rounded'} onclick={() => (finderShape = 'rounded')}>Rounded</button>
							<button type="button" aria-pressed={finderShape === 'circle'} onclick={() => (finderShape = 'circle')}>Circle</button>
						</div>
					</div>
				</section>

				<!-- WARNA -->
				<section id="warna" class="card scroll-mt-24">
					<span class="eyebrow">02 — Colors</span>
					<h2 class="card-title mt-2">QR &amp; corner colors</h2>

					<div class="mt-5">
						<span class="eyebrow block mb-2">Quick presets</span>
						<div class="flex flex-wrap gap-2">
							{#each PRESETS as p}
								<button type="button" class="chip" onclick={() => applyPreset(p)}>
									<i style="background:{p.dot}"></i>{p.n}
								</button>
							{/each}
						</div>
					</div>

					<div class="grid sm:grid-cols-2 gap-5 mt-6">
						<div>
							<span class="eyebrow block mb-2">Dot color</span>
							<ColorInput bind:value={fg} ariaLabel="QR dot color" />
						</div>
						<div>
							<div class="flex items-center justify-between gap-3 mb-2">
								<span class="eyebrow">Background color</span>
								<label class="flex items-center gap-2 text-[12px] text-ash cursor-pointer">
									Transparent
									<button
										type="button"
										role="switch"
										class="switch"
										aria-checked={transparent}
										aria-label="Transparent background"
										onclick={() => (transparent = !transparent)}
									></button>
								</label>
							</div>
							<ColorInput bind:value={bg} ariaLabel="QR background color" disabled={transparent} />
						</div>
					</div>

					<div class="divider"></div>

					<div class="flex items-center justify-between gap-4">
						<div>
							<h3 class="text-[14px] font-medium">Warna kotak sudut</h3>
							<p class="hint mt-1">Bingkai luar dan titik tengah, per sudut.</p>
						</div>
						<label class="flex items-center gap-2 text-[12px] text-ash cursor-pointer flex-none">
							Samakan
							<button
								type="button"
								role="switch"
								class="switch"
								aria-checked={sync}
								aria-label="Samakan warna ketiga sudut"
								onclick={toggleSync}
							></button>
						</label>
					</div>
					<div class="mt-3">
						{#each FINDERS as f, i}
							<div class="frow" class:off={sync && i > 0}>
								<span class="fname">{f.n}</span>
								<ColorInput
									value={effFinders[i].frame}
									caption="Bingkai"
									ariaLabel={`Bingkai ${f.n}`}
									onchange={(val) => {
										finders[i].frame = val;
									}}
								/>
								<ColorInput
									value={effFinders[i].eye}
									caption="Titik tengah"
									ariaLabel={`Titik ${f.n}`}
									onchange={(val) => {
										finders[i].eye = val;
									}}
								/>
							</div>
						{/each}
					</div>
				</section>

				<!-- LOGO -->
				<section id="logo" class="card scroll-mt-24">
					<div class="flex items-start justify-between gap-4">
						<div>
							<span class="eyebrow">03 — Logo</span>
							<h2 class="card-title mt-2">Center QR icon</h2>
						</div>
						<button
							type="button"
							role="switch"
							class="switch mt-1"
							aria-checked={logoOn}
							aria-label="Aktifkan logo di tengah"
							onclick={() => (logoOn = !logoOn)}
						></button>
					</div>

					<div class="mt-5 space-y-5" class:off={!logoOn}>
						<label
							class="drop"
							class:over={dragOver}
							ondragenter={(e) => {
								e.preventDefault();
								dragOver = true;
							}}
							ondragover={(e) => {
								e.preventDefault();
								dragOver = true;
							}}
							ondragleave={(e) => {
								e.preventDefault();
								dragOver = false;
							}}
							ondrop={(e) => {
								e.preventDefault();
								dragOver = false;
								loadLogo(e.dataTransfer?.files[0]);
							}}
						>
							<span class="logo-prev"><img src={logoSrc || DEFAULT_LOGO} alt="Pratinjau logo" /></span>
							<span class="min-w-0 flex-1">
								<span class="block text-[14px] font-medium">{logoName}</span>
								<span class="block hint">Click or drag image here · PNG, JPG, SVG, WEBP · max 5 MB</span>
							</span>
							<input
								type="file"
								accept="image/*"
								class="sr-only"
								onchange={(e) => {
									loadLogo(e.currentTarget.files?.[0]);
									e.currentTarget.value = '';
								}}
							/>
						</label>

						{#if logoSrc !== DEFAULT_LOGO}
							<button
								type="button"
								class="btn btn-dark"
								onclick={() => {
									logoSrc = DEFAULT_LOGO;
									logoName = 'Ikon bawaan';
								}}
							>
								Reset to default icon
							</button>
						{/if}

						<div class="pt-3 border-t border-white/10 space-y-3">
							<div>
								<label for="faviconUrl" class="eyebrow block mb-2">Ambil Favicon Website</label>
								<div class="flex gap-2">
									<input
										id="faviconUrl"
										type="text"
										class="field flex-1 min-w-0"
										placeholder="contoh: github.com"
										bind:value={faviconUrl}
										onkeydown={(e) => {
											if (e.key === 'Enter') {
												e.preventDefault();
												handleFetchFavicon();
											}
										}}
									/>
									<button
										type="button"
										class="btn btn-dark shrink-0"
										disabled={faviconLoading}
										onclick={handleFetchFavicon}
									>
										{faviconLoading ? 'Mengunduh...' : 'Ambil Favicon'}
									</button>
								</div>
								{#if faviconError}
									<p class="text-xs text-red-400 mt-2">{faviconError}</p>
								{:else}
									<p class="hint mt-2">Favicon diunduh & disimpan sementara di IndexedDB browser untuk ikon tengah QR.</p>
								{/if}
							</div>

							{#if savedFavicons.length > 0}
								<div>
									<div class="flex items-center justify-between mb-2">
										<span class="eyebrow">Favicon tersimpan</span>
										<button
											type="button"
											class="text-xs text-white/50 hover:text-red-400 transition-colors cursor-pointer"
											onclick={handleClearFavicons}
										>
											Hapus semua
										</button>
									</div>
									<div class="flex flex-wrap gap-2">
										{#each savedFavicons as item (item.domain)}
											<div class="inline-flex items-center gap-1.5 rounded-lg bg-white/5 border border-white/10 pl-2 pr-1 py-1">
												<button
													type="button"
													class="inline-flex items-center gap-1.5 text-xs text-white/90 hover:text-white cursor-pointer"
													onclick={() => useSavedFavicon(item)}
													title={`Gunakan favicon ${item.domain}`}
												>
													<img src={item.dataUrl} alt={item.domain} class="w-4 h-4 rounded-sm object-contain" />
													<span>{item.domain}</span>
												</button>
												<button
													type="button"
													class="text-white/40 hover:text-red-400 px-1 text-xs cursor-pointer"
													onclick={() => removeSavedFavicon(item.domain)}
													aria-label={`Hapus favicon ${item.domain}`}
													title="Hapus"
												>
													×
												</button>
											</div>
										{/each}
									</div>
								</div>
							{/if}
						</div>

						<div>
							<div class="flex items-center justify-between mb-3">
								<label for="logoSize" class="eyebrow">Ukuran logo</label>
								<span class="badge mono">{logoSize}%</span>
							</div>
							<input id="logoSize" type="range" min="10" max="30" step="1" bind:value={logoSize} />
						</div>

						<div class="grid sm:grid-cols-2 gap-5">
							<div>
								<span class="eyebrow block mb-2">Bentuk logo</span>
								<div class="seg" role="group" aria-label="Bentuk logo">
									<button type="button" aria-pressed={logoShape === 'circle'} onclick={() => (logoShape = 'circle')}>Bulat</button>
									<button type="button" aria-pressed={logoShape === 'rounded'} onclick={() => (logoShape = 'rounded')}>Rounded</button>
									<button type="button" aria-pressed={logoShape === 'square'} onclick={() => (logoShape = 'square')}>Kotak</button>
								</div>
							</div>
							<div>
								<div class="flex items-center justify-between mb-2">
									<span class="eyebrow">Latar logo</span>
									<button
										type="button"
										role="switch"
										class="switch"
										aria-checked={plate}
										aria-label="Latar di belakang logo"
										onclick={() => (plate = !plate)}
									></button>
								</div>
								<p class="hint">Plat berwarna latar di belakang logo agar kontras.</p>
							</div>
						</div>

						<div class="flex items-center justify-between gap-4 pt-1">
							<div>
								<span class="eyebrow">Warna otomatis dari gambar</span>
								<p class="hint mt-0.5">Otomatis sesuaikan warna QR &amp; kotak sudut saat gambar dipilih.</p>
							</div>
							<button
								type="button"
								role="switch"
								class="switch shrink-0"
								aria-checked={autoColorFromLogo}
								aria-label="Sesuaikan warna QR otomatis dari gambar"
								onclick={() => {
									autoColorFromLogo = !autoColorFromLogo;
									if (autoColorFromLogo && logoSrc) {
										applyAutoColors(logoSrc);
									}
								}}
							></button>
						</div>
						<p class="hint">Titik QR di area logo otomatis dikosongkan dan koreksi error dikunci ke level H supaya tetap terbaca.</p>
					</div>
				</section>

				<!-- LANJUTAN -->
				<section id="lanjutan" class="card scroll-mt-24">
					<span class="eyebrow">04 — Lanjutan</span>
					<h2 class="card-title mt-2">Pengaturan tambahan</h2>
					<div class="grid sm:grid-cols-2 gap-5 mt-5">
						<div>
							<div class="flex items-center justify-between mb-3">
								<label for="margin" class="eyebrow">Quiet zone</label>
								<span class="badge mono">{margin}</span>
							</div>
							<input id="margin" type="range" min="0" max="8" step="1" bind:value={margin} />
							<p class="hint mt-2">Jarak kosong di tepi QR (dalam modul). Standar: 4.</p>
						</div>
						<div>
							<label for="ecl" class="eyebrow block mb-3">Koreksi error</label>
							<select
								id="ecl"
								class="select"
								value={effectiveEcl}
								disabled={logoActive}
								onchange={(e) => (ecl = e.currentTarget.value as ErrorCorrectionLevel)}
							>
								<option value="L">L — 7%</option>
								<option value="M">M — 15%</option>
								<option value="Q">Q — 25%</option>
								<option value="H">H — 30%</option>
							</select>
							<p class="hint mt-2">
								{logoActive
									? 'Dikunci ke H karena logo aktif, agar QR tetap terbaca.'
									: 'Level lebih tinggi = QR lebih padat tapi lebih tahan rusak.'}
							</p>
						</div>
					</div>
				</section>
			</div>
		</div>

		<Footer />
	</main>
</div>

{#if showSavedToast}
	<div
		transition:fade={{ duration: 300 }}
		class="fixed bottom-4 right-4 z-50 glass rounded-xl px-4 py-3 shadow-xl border border-white/15 flex items-center gap-3 max-w-sm"
		role="status"
		aria-live="polite"
	>
		<div class="min-w-0 flex-1">
			<p class="text-[12px] text-white/90 leading-snug">
				Your QR settings are auto-saved in this browser.
			</p>
		</div>
		<button
			type="button"
			class="text-[12px] font-medium text-red-400 hover:text-red-300 shrink-0 cursor-pointer"
			onclick={handleClearSavedData}
		>
			Clear Data
		</button>
		<button
			type="button"
			class="text-white/40 hover:text-white text-sm leading-none px-1 cursor-pointer"
			onclick={() => (showSavedToast = false)}
			aria-label="Close notification"
		>
			×
		</button>
	</div>
{/if}
