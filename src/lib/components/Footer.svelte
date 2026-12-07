<script lang="ts">
	interface NavLink {
		label: string;
		href: string;
	}

	interface Props {
		appName?: string;
		description?: string;
		logoSrc?: string;
		repoUrl?: string;
		sections?: NavLink[];
		year?: number;
	}

	let {
		appName = 'QR Studio',
		description = 'QR Studio is a free, open-source QR code generator that lets you create high-quality QR codes for URLs, text, contacts, and more in seconds. Built with a simple, intuitive interface and a strict focus on FREE, NO ADS, and PRIVACY — processed 100% locally in your browser.',
		logoSrc = '/favicon-32x32.png',
		repoUrl = 'https://github.com/christianxavierVibecode/',
		sections = [
			{ label: 'Style', href: '#gaya' },
			{ label: 'Colors', href: '#warna' },
			{ label: 'Logo', href: '#logo' },
			{ label: 'Advanced', href: '#lanjutan' }
		],
		year = new Date().getFullYear()
	}: Props = $props();

	const socials = [
		{
			name: 'GitHub',
			href: 'https://github.com/christianxavierVibecode/',
			path: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z'
		},
		{
			name: 'YouTube',
			href: 'https://www.youtube.com/@ChristianXavier-VibeCode',
			path: 'M15.67 4.25a2.01 2.01 0 0 0-1.42-1.42C13 2.5 8 2.5 8 2.5s-5 0-6.25.33A2.01 2.01 0 0 0 .33 4.25C0 5.5 0 8 0 8s0 2.5.33 3.75a2.01 2.01 0 0 0 1.42 1.42C3 13.5 8 13.5 8 13.5s5 0 6.25-.33a2.01 2.01 0 0 0 1.42-1.42C16 10.5 16 8 16 8s0-2.5-.33-3.75ZM6.4 10.4V5.6L10.56 8 6.4 10.4Z'
		},
		{
			name: 'Instagram',
			href: 'https://www.instagram.com/christianxavier.vibecode',
			path: 'M8 1.44c2.14 0 2.39.01 3.23.05.78.04 1.2.17 1.49.28.37.14.64.32.92.6.28.28.46.55.6.92.11.29.24.71.28 1.49.04.84.05 1.09.05 3.23s-.01 2.39-.05 3.23c-.04.78-.17 1.2-.28 1.49a2.5 2.5 0 0 1-.6.92c-.28.28-.55.46-.92.6-.29.11-.71.24-1.49.28-.84.04-1.09.05-3.23.05s-2.39-.01-3.23-.05c-.78-.04-1.2-.17-1.49-.28a2.5 2.5 0 0 1-.92-.6 2.5 2.5 0 0 1-.6-.92c-.11-.29-.24-.71-.28-1.49-.04-.84-.05-1.09-.05-3.23s.01-2.39.05-3.23c.04-.78.17-1.2.28-1.49.14-.37.32-.64.6-.92.28-.28.55-.46.92-.6.29-.11.71-.24 1.49-.28.84-.04 1.09-.05 3.23-.05ZM8 0C5.83 0 5.56.01 4.7.05 3.85.09 3.27.22 2.76.42c-.53.2-.98.48-1.42.92C.9 1.78.62 2.23.42 2.76.22 3.27.09 3.85.05 4.7.01 5.56 0 5.83 0 8s.01 2.44.05 3.3c.04.85.17 1.43.37 1.94.2.53.48.98.92 1.42.44.44.89.72 1.42.92.51.2 1.09.33 1.94.37.86.04 1.13.05 3.3.05s2.44-.01 3.3-.05c.85-.04 1.43-.17 1.94-.37.53-.2.98-.48 1.42-.92.44-.44.72-.89.92-1.42.2-.51.33-1.09.37-1.94.04-.86.05-1.13.05-3.3s-.01-2.44-.05-3.3c-.04-.85-.17-1.43-.37-1.94a3.9 3.9 0 0 0-.92-1.42A3.9 3.9 0 0 0 13.24.42c-.51-.2-1.09-.33-1.94-.37C10.44.01 10.17 0 8 0Zm0 3.89a4.11 4.11 0 1 0 0 8.22 4.11 4.11 0 0 0 0-8.22Zm0 6.78a2.67 2.67 0 1 1 0-5.34 2.67 2.67 0 0 1 0 5.34Zm5.23-6.94a.96.96 0 1 1-1.92 0 .96.96 0 0 1 1.92 0Z'
		},
		{
			name: 'Facebook',
			href: 'http://facebook.com/christianxavier.vibecode',
			path: 'M16 8a8 8 0 1 0-9.25 7.9v-5.59H4.72V8h2.03V6.24c0-2 1.19-3.11 3.02-3.11.87 0 1.79.16 1.79.16v1.97h-1.01c-.99 0-1.3.62-1.3 1.25V8h2.21l-.35 2.31H9.25v5.59A8 8 0 0 0 16 8Z'
		},
		{
			name: 'Telegram',
			href: 'http://t.me/christianxaviervibecode',
			path: 'M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0Zm3.93 5.45-1.31 6.18c-.1.44-.36.55-.73.34l-2.01-1.48-.97.93c-.11.11-.2.2-.41.2l.14-2.05 3.73-3.37c.16-.14-.04-.22-.25-.08L5.51 9.02l-1.98-.62c-.43-.13-.44-.43.09-.64l7.74-2.98c.36-.13.67.09.57.67Z'
		}
	];
</script>

<footer class="mt-20 border-t border-white/10 pt-12 pb-8">
	<div class="grid grid-cols-1 md:grid-cols-12 gap-10">
		<!-- Brand & Socials -->
		<div class="md:col-span-5 space-y-4">
			<a href="#top" class="inline-flex items-center gap-2.5 text-white">
				<img src={logoSrc} alt="" width="20" height="20" class="w-5 h-5 rounded-sm" aria-hidden="true" />
				<span class="text-[14px] font-medium tracking-tight">{appName}</span>
			</a>
			<p class="text-[13px] leading-relaxed text-white/50 max-w-sm">
				{description}
			</p>
			<div class="flex items-center gap-2 pt-1">
				{#each socials as item (item.name)}
					<a
						href={item.href}
						target="_blank"
						rel="noopener noreferrer"
						aria-label={item.name}
						title={item.name}
						class="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
					>
						<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
							<path d={item.path} />
						</svg>
					</a>
				{/each}
			</div>
		</div>

		<!-- Link Columns -->
		<div class="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-[13px]">
			<div class="space-y-3">
				<h3 class="font-medium text-white/90">Navigation</h3>
				<ul class="space-y-2 text-white/50">
					{#each sections as sec (sec.href)}
						<li>
							<a href={sec.href} class="hover:text-white transition-colors">{sec.label}</a>
						</li>
					{/each}
				</ul>
			</div>

			<div class="space-y-3">
				<h3 class="font-medium text-white/90">Open Source</h3>
				<ul class="space-y-2 text-white/50">
					<li>
						<a href={repoUrl} target="_blank" rel="noopener noreferrer" class="hover:text-white transition-colors">
							GitHub Repository
						</a>
					</li>
					<li>
						<a
							href={`${repoUrl.replace(/\/$/, '')}/issues`}
							target="_blank"
							rel="noopener noreferrer"
							class="hover:text-white transition-colors"
						>
							Report an Issue
						</a>
					</li>
					<li>
						<span class="text-white/40">MIT License</span>
					</li>
				</ul>
			</div>

			<div class="space-y-3 col-span-2 sm:col-span-1">
				<h3 class="font-medium text-white/90">Connect</h3>
				<ul class="space-y-2 text-white/50">
					<li>
						<a
							href="https://christianxavier.web.id"
							target="_blank"
							rel="noopener noreferrer"
							class="hover:text-white transition-colors"
						>
							Official Website
						</a>
					</li>
					<li>
						<a
							href="http://t.me/christianxaviervibecode"
							target="_blank"
							rel="noopener noreferrer"
							class="hover:text-white transition-colors"
						>
							Telegram
						</a>
					</li>
					<li>
						<a href="mailto:christianxavier.vibecode@gmail.com" class="hover:text-white transition-colors break-all">
							Email
						</a>
					</li>
				</ul>
			</div>
		</div>
	</div>

	<!-- Bottom Bar -->
	<div class="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-white/40">
		<p>© {year} {appName}. Open Source (MIT).</p>
		<p>
			Crafted by
			<a
				href="https://christianxavier.web.id"
				target="_blank"
				rel="noopener noreferrer"
				class="text-white/60 hover:text-white transition-colors ml-1"
			>
				Christian Xavier
			</a>
		</p>
	</div>
</footer>
