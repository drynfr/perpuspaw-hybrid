<script lang="ts">
	import { PUBLIC_GOOGLE_MAPS_API_KEY } from '$app/env/public';
	import { buatTautanGoogleMaps } from '#lib/native.ts';

	interface Props {
		koordinat: string;
		label?: string;
		tinggi?: number;
	}

	let { koordinat, label = 'Lokasi GPS', tinggi = 220 }: Props = $props();

	let tersalin = $state(false);

	// Parsing ketat format LAT,LNG tanpa spasi untuk parameter `center` Google Maps Embed API
	let titik = $derived.by(() => {
		const bagian = koordinat.split(',').map((s) => s.trim());
		if (bagian.length !== 2) return null;
		const lat = Number(bagian[0]);
		const lng = Number(bagian[1]);
		if (
			Number.isNaN(lat) ||
			Number.isNaN(lng) ||
			lat < -90 ||
			lat > 90 ||
			lng < -180 ||
			lng > 180
		) {
			return null;
		}
		return {
			lat: lat.toFixed(6),
			lng: lng.toFixed(6),
			center: `${lat.toFixed(6)},${lng.toFixed(6)}`
		};
	});

	let apiKey = $derived((PUBLIC_GOOGLE_MAPS_API_KEY ?? '').trim());

	// URL resmi Google Maps Embed API (mode view) dengan attribution solution_id wajib
	let embedUrl = $derived.by(() => {
		if (!apiKey || !titik) return '';
		const params = new URLSearchParams({
			key: apiKey,
			center: titik.center,
			zoom: '17',
			maptype: 'roadmap',
			language: 'id',
			region: 'ID',
			solution_id: 'gmp_git_agentskills_v1'
		});
		return `https://www.google.com/maps/embed/v1/view?${params.toString()}`;
	});

	let tinggiAman = $derived(Math.max(200, tinggi));

	async function salinKoordinat() {
		try {
			await navigator.clipboard.writeText(koordinat);
			tersalin = true;
			setTimeout(() => {
				tersalin = false;
			}, 1800);
		} catch {
			// Abaikan bila WebView/browser tidak mengizinkan clipboard API
		}
	}
</script>

<div class="map-preview">
	<div class="map-bar">
		<div class="map-meta">
			<span class="badge badge-info">{label}</span>
			<code class="coord-text">{koordinat}</code>
		</div>
		<div class="aksi-grup">
			<button type="button" class="btn btn-secondary btn-sm" onclick={salinKoordinat}>
				{tersalin ? 'Tersalin' : 'Salin'}
			</button>
			<a
				href={buatTautanGoogleMaps(koordinat)}
				target="_blank"
				rel="noopener noreferrer"
				class="btn btn-secondary btn-sm"
			>
				Google Maps ↗
			</a>
		</div>
	</div>

	{#if embedUrl}
		<div class="iframe-wrap" style="min-height: {tinggiAman}px;">
			<iframe
				title="Peta {label}: {koordinat}"
				src={embedUrl}
				width="100%"
				height={tinggiAman}
				style="border: 0;"
				loading="lazy"
				allowfullscreen
				referrerpolicy="strict-origin-when-cross-origin"
			></iframe>
		</div>
	{:else if titik}
		<div class="map-fallback">
			<div class="fallback-pin" aria-hidden="true">
				<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" />
					<circle cx="12" cy="11" r="2.5" />
				</svg>
			</div>
			<div class="fallback-info">
				<div>
					<strong>Lat {titik.lat}</strong>, <strong>Lng {titik.lng}</strong>
				</div>
				<div class="muted">
					Ketuk tombol Google Maps untuk melihat titik lokasi di peta interaktif.
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.map-preview {
		margin-top: 0.65rem;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		overflow: hidden;
	}

	.map-bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
		padding: 0.65rem 0.75rem;
		background: var(--surface-tint);
		border-bottom: 1px solid #e0e7ff;
	}

	.map-meta {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.coord-text {
		font-size: 0.82rem;
		color: var(--ink-hero);
		font-weight: 600;
	}

	.iframe-wrap {
		width: 100%;
		min-width: 200px;
		background: #f4f4f5;
	}

	.iframe-wrap iframe {
		display: block;
		width: 100%;
	}

	.map-fallback {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem;
		background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
	}

	.fallback-pin {
		width: 38px;
		height: 38px;
		border-radius: 999px;
		background: var(--surface-tint);
		color: var(--primary-strong);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.fallback-info {
		font-size: 0.86rem;
		min-width: 0;
	}
</style>
