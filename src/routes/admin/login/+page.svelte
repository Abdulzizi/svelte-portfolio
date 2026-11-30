<script lang="ts">
	import { enhance } from '$app/forms';
	import { focusInvalid } from '$lib/components/admin/enhance';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
	let submitting = $state(false);
	let codeInput = $state<HTMLInputElement>();

	const credsBad = $derived(form?.error && !form.needCode ? 'true' : undefined);
	const codeBad = $derived(form?.error && form.needCode ? 'true' : undefined);

	$effect(() => {
		codeInput?.focus();
	});
</script>

<svelte:head>
	<title>Admin login | Abdul Jawad Azizi</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main id="main-content" class="wrap">
	<div class="card">
		<h1 class="font-hand text-3xl font-extrabold leading-none">Sign <span class="text-[var(--accent)]">in</span></h1>

		<form
			method="POST"
			class="mt-6 flex flex-col gap-4"
			novalidate
			use:enhance={() => {
				submitting = true;
				return async ({ result, update, formElement }) => {
					await update();
					submitting = false;
					await focusInvalid(result, formElement);
				};
			}}
		>
			<label class="field" for="email">
				<span>Email</span>
				<input
					id="email"
					name="email"
					type="email"
					autocomplete="username"
					required
					value={form?.email ?? ''}
					aria-invalid={credsBad}
					aria-describedby={credsBad ? 'login-err' : undefined}
				/>
			</label>

			<label class="field" for="password">
				<span>Password</span>
				<input
					id="password"
					name="password"
					type="password"
					autocomplete="current-password"
					required
					aria-invalid={credsBad}
					aria-describedby={credsBad ? 'login-err' : undefined}
				/>
			</label>

			{#if form?.needCode}
				<label class="field" for="code">
					<span>Authenticator or recovery code</span>
					<input
						id="code"
						name="code"
						type="text"
						autocomplete="one-time-code"
						maxlength="12"
						required
						bind:this={codeInput}
						aria-invalid={codeBad}
						aria-describedby={codeBad ? 'login-err' : undefined}
					/>
				</label>
			{/if}

			<div class="flex items-center gap-4">
				<button type="submit" class="save font-hand font-extrabold" disabled={submitting}>
					{submitting ? 'Signing in' : 'Sign in'}
				</button>
				<p role="status" aria-live="polite" class="text-sm">
					{#if form?.error}<span class="err" id="login-err">{form.error}</span>{:else if form?.needCode}Enter your authenticator code{/if}
				</p>
			</div>
		</form>

		<a href="/" class="back font-mono">← Back</a>
	</div>
</main>

<style>
	.wrap { min-height: 100dvh; display: grid; place-items: center; padding: 2rem; }
	.card { width: 100%; max-width: 22rem; }
	.back { display: inline-block; margin-top: 2rem; }
</style>
