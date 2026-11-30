<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import Field from '$lib/components/admin/Field.svelte';
	import { focusInvalid } from '$lib/components/admin/enhance';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const setup = $derived(form && 'setup' in form ? form.setup : undefined);
	const codes = $derived(form && 'codes' in form ? form.codes : undefined);
	let acked = $state(false);
	let copyMsg = $state('');
	let busy = $state('');
	let failed = $state('');
	$effect(() => {
		if (codes) {
			acked = false;
			copyMsg = '';
		}
	});

	const run =
		(name: string): SubmitFunction =>
		() => {
			busy = name;
			return async ({ result, update, formElement }) => {
				await update();
				busy = '';
				failed = result.type === 'failure' ? name : '';
				await focusInvalid(result, formElement);
			};
		};

	const bad = (name: string) => (failed === name && form?.error ? 'true' : undefined);
	const errId = (name: string) => (bad(name) ? `${name}-err` : undefined);

	async function copy() {
		try {
			await navigator.clipboard.writeText(codes!.join('\n'));
			copyMsg = 'Copied';
		} catch {
			copyMsg = 'Copy failed, use Download';
		}
	}

	function download() {
		const url = URL.createObjectURL(new Blob([codes!.join('\n') + '\n'], { type: 'text/plain' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = 'recovery-codes.txt';
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<svelte:head>
	<title>Security | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet failure(name: string)}
	{#if failed === name && form?.error}<p class="err" id={`${name}-err`} role="alert">{form.error}</p>{/if}
{/snippet}

<section class="flex max-w-md flex-col gap-4">
	<h1 class="font-hand text-3xl font-extrabold">Security</h1>
	<p class="font-mono text-sm">Two-factor authentication: {data.enabled ? 'ON' : 'OFF'}</p>

	{#if data.secretError}
		<p class="err" role="alert">The stored 2FA secret cannot be decrypted. Check TOTP_ENCRYPTION_KEY. Admin login is blocked until it is fixed.</p>
	{:else if !data.encryptionConfigured}
		<p class="err" role="alert">Set TOTP_ENCRYPTION_KEY to encrypt the secret at rest.</p>
	{/if}

	{#if form && 'done' in form && form.done}<p role="status">{form.done}</p>{/if}

	{#if codes && !acked}
		<div class="flex flex-col gap-3">
			<p class="text-sm">Save these recovery codes now. Each works once and they will not be shown again.</p>
			<ul class="font-mono text-sm">{#each codes as c (c)}<li>{c}</li>{/each}</ul>
			<div class="flex gap-3">
				<button type="button" class="btn font-hand font-extrabold" onclick={copy}>Copy</button>
				<button type="button" class="btn font-hand font-extrabold" onclick={download}>Download</button>
				<button type="button" class="btn font-hand font-extrabold" onclick={() => (acked = true)}>I saved them</button>
			</div>
			<p class="text-sm" role="status">{copyMsg}</p>
		</div>
	{:else if data.enabled}
		{#if setup}
			<div class="flex flex-col gap-3">
				<h2 class="font-hand text-xl font-extrabold">Replace authenticator</h2>
				<p class="text-sm">Scan this QR code with the new authenticator app, or enter the secret manually.</p>
				<img src={setup.qr} alt="New authenticator QR code" width="220" height="220" />
				<p class="font-mono text-sm break-all">{setup.secret}</p>
				<form method="POST" action="?/enable" use:enhance={run('enable')} class="flex flex-col gap-3">
					<input type="hidden" name="secret" value={setup.secret} />
					<Field id="enable-password" label="Password">
						{#snippet children()}
							<input id="enable-password" name="password" type="password" autocomplete="current-password" required aria-invalid={bad('enable')} aria-describedby={errId('enable')} />
						{/snippet}
					</Field>
					<Field id="currentCode" label="Current 6-digit code">
						{#snippet children()}
							<input id="currentCode" name="currentCode" autocomplete="one-time-code" maxlength="11" required aria-invalid={bad('enable')} aria-describedby={errId('enable')} />
						{/snippet}
					</Field>
					<Field id="code" label="New authenticator's 6-digit code">
						{#snippet children()}
							<input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required aria-invalid={bad('enable')} aria-describedby={errId('enable')} />
						{/snippet}
					</Field>
					{@render failure('enable')}
					<button class="btn font-hand font-extrabold" disabled={busy === 'enable'}>Confirm and replace</button>
				</form>
			</div>
		{:else}
			<form method="POST" action="?/start" use:enhance={run('start')} class="flex flex-col gap-3">
				<Field id="start-password" label="Password">
					{#snippet children()}
						<input id="start-password" name="password" type="password" autocomplete="current-password" required aria-invalid={bad('start')} aria-describedby={errId('start')} />
					{/snippet}
				</Field>
				<button class="btn font-hand font-extrabold" disabled={busy === 'start'}>Replace authenticator</button>
				{@render failure('start')}
			</form>
		{/if}
		<form method="POST" action="?/regenerate" use:enhance={run('regenerate')} class="flex flex-col gap-3">
			<Field id="regenerate-code" label="Current 6-digit code or recovery code (regenerate recovery codes)">
				{#snippet children()}
					<input id="regenerate-code" name="code" autocomplete="one-time-code" maxlength="11" required aria-invalid={bad('regenerate')} aria-describedby={errId('regenerate')} />
				{/snippet}
			</Field>
			{@render failure('regenerate')}
			<button class="btn font-hand font-extrabold" disabled={busy === 'regenerate'}>Regenerate recovery codes</button>
		</form>
		<form method="POST" action="?/disable" use:enhance={run('disable')} class="flex flex-col gap-3">
			<Field id="disable-code" label="Current 6-digit code or recovery code">
				{#snippet children()}
					<input id="disable-code" name="code" autocomplete="one-time-code" maxlength="11" required aria-invalid={bad('disable')} aria-describedby={errId('disable')} />
				{/snippet}
			</Field>
			{@render failure('disable')}
			<button class="btn font-hand font-extrabold" disabled={busy === 'disable'}>Disable two-factor authentication</button>
		</form>
	{:else if setup}
		<img src={setup.qr} alt="TOTP QR code" width="220" height="220" />
		<p class="font-mono text-sm break-all">{setup.secret}</p>
		<form method="POST" action="?/enable" use:enhance={run('enable')} class="flex flex-col gap-3">
			<input type="hidden" name="secret" value={setup.secret} />
			<Field id="enable-password" label="Password">
				{#snippet children()}
					<input id="enable-password" name="password" type="password" autocomplete="current-password" required aria-invalid={bad('enable')} aria-describedby={errId('enable')} />
				{/snippet}
			</Field>
			<Field id="code" label="Confirm with 6-digit code">
				{#snippet children()}
					<input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required aria-invalid={bad('enable')} aria-describedby={errId('enable')} />
				{/snippet}
			</Field>
			{@render failure('enable')}
			<button class="btn font-hand font-extrabold" disabled={busy === 'enable'}>Confirm and enable</button>
		</form>
	{:else}
		<form method="POST" action="?/start" use:enhance={run('start')} class="flex flex-col gap-3">
			<Field id="start-password" label="Password">
				{#snippet children()}
				<input id="start-password" name="password" type="password" autocomplete="current-password" required aria-invalid={bad('start')} aria-describedby={errId('start')} />
				{/snippet}
			</Field>
			<button class="btn font-hand font-extrabold" disabled={busy === 'start'}>Enable</button>
			{@render failure('start')}
		</form>
	{/if}

	<form method="POST" action="?/revokeSessions" use:enhance={run('revoke')} class="flex flex-col gap-3">
		{@render failure('revoke')}
		<button class="btn font-hand font-extrabold" disabled={busy === 'revoke'}>Sign out other devices</button>
	</form>
</section>

<style>
	.btn {
		border: 1px solid var(--accent);
		color: var(--accent);
		padding: 0.5rem 1.5rem;
		align-self: flex-start;
	}
	.btn:hover:not(:disabled) {
		background: var(--accent);
		color: var(--bg);
	}
	.btn:disabled {
		opacity: 0.5;
	}
</style>
