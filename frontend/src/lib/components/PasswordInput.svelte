<script lang="ts">
	interface Props {
		id: string;
		value: string;
		placeholder?: string;
		autocomplete?: 'current-password' | 'new-password' | 'off';
		disabled?: boolean;
	}

	let {
		id,
		value = $bindable(''),
		placeholder = 'Minimal 8 karakter',
		autocomplete = 'current-password',
		disabled = false
	}: Props = $props();

	let tampilkan = $state(false);
</script>

<div class="password-field">
	<input
		{id}
		type={tampilkan ? 'text' : 'password'}
		bind:value
		{placeholder}
		{autocomplete}
		{disabled}
	/>
	<button
		type="button"
		class="toggle-eye"
		onclick={() => (tampilkan = !tampilkan)}
		aria-label={tampilkan ? 'Sembunyikan password' : 'Tampilkan password'}
		title={tampilkan ? 'Sembunyikan password' : 'Tampilkan password'}
		{disabled}
	>
		{#if tampilkan}
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="18"
				height="18"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
				<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
				<line x1="1" y1="1" x2="23" y2="23" />
			</svg>
		{:else}
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="18"
				height="18"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
				<circle cx="12" cy="12" r="3" />
			</svg>
		{/if}
	</button>
</div>

<style>
	.password-field {
		position: relative;
		display: flex;
		align-items: center;
	}

	.password-field input {
		width: 100%;
		padding-right: 2.75rem;
	}

	.toggle-eye {
		position: absolute;
		right: 0.45rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border: none;
		background: transparent;
		color: var(--muted, #6b7280);
		cursor: pointer;
		border-radius: 6px;
		padding: 0;
	}

	.toggle-eye:hover:not(:disabled) {
		color: var(--text, #111827);
		background: rgba(0, 0, 0, 0.05);
	}

	.toggle-eye:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
