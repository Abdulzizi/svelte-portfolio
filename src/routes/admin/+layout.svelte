<script lang="ts">
	import { page } from '$app/state';
	import './admin.css';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	let showChrome = $derived(page.url.pathname !== '/admin/login');
	let drawerOpen = $state(false);

	const groups = [
		{
			label: 'Overview',
			items: [{ href: '/admin', label: 'Dashboard' }]
		},
		{
			label: 'Content',
			items: [
				{ href: '/admin/projects', label: 'Projects' },
				{ href: '/admin/posts', label: 'Posts' },
				{ href: '/admin/story', label: 'Story' }
			]
		},
		{
			label: 'Audience',
			items: [{ href: '/admin/inbox', label: 'Inbox', badge: true }]
		},
		{
			label: 'System',
			items: [
				{ href: '/admin/cv', label: 'CV' },
				{ href: '/admin/settings', label: 'Settings' },
				{ href: '/admin/backup', label: 'Backup' },
				{ href: '/admin/security', label: 'Security' }
			]
		}
	];

	const isActive = (href: string, path: string) =>
		href === '/admin' ? path === '/admin' : path === href || path.startsWith(href + '/');

	const activeLabel = $derived(
		groups.flatMap((g) => g.items).find((item) => isActive(item.href, page.url.pathname))?.label ?? 'Admin'
	);

	$effect(() => {
		page.url.pathname;
		drawerOpen = false;
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (drawerOpen && e.key === 'Escape') drawerOpen = false;
	}}
/>

{#if showChrome}
	<div class="shell">
		<header class="mobile-bar">
			<div class="mobile-title">
				<span class="brand font-mono">ADMIN</span>
				<span class="crumb font-mono">{activeLabel}</span>
			</div>
			<button
				type="button"
				class="menu-btn font-mono"
				aria-expanded={drawerOpen}
				aria-controls="admin-sidebar"
				onclick={() => (drawerOpen = !drawerOpen)}
			>
				{#if data.unreadCount > 0}
					<span class="dot" aria-hidden="true"></span>
				{/if}
				{drawerOpen ? 'Close' : 'Menu'}
			</button>
		</header>

		{#if drawerOpen}
			<button
				type="button"
				class="backdrop"
				aria-label="Close navigation menu"
				onclick={() => (drawerOpen = false)}
			></button>
		{/if}

		<aside id="admin-sidebar" class="sidebar" class:open={drawerOpen} aria-label="Admin navigation">
			<div class="side-top">
				<span class="brand font-mono">ADMIN</span>
				<a href="/" class="site-link font-mono" target="_blank" rel="noopener">Site ↗</a>
			</div>

			<nav class="nav-groups" aria-label="Admin sections">
				{#each groups as group (group.label)}
					<div class="nav-group">
						<p class="group-label font-mono">{group.label}</p>
						<ul class="group-list">
							{#each group.items as sec (sec.href)}
								<li>
									<a
										href={sec.href}
										class="nav-link font-mono"
										class:active={isActive(sec.href, page.url.pathname)}
										aria-current={isActive(sec.href, page.url.pathname) ? 'page' : undefined}
									>
										<span>{sec.label}</span>
										{#if 'badge' in sec && sec.badge && data.unreadCount > 0}
											<span class="badge-unread" aria-label={`${data.unreadCount} unread`}>
												{data.unreadCount}
											</span>
										{/if}
									</a>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</nav>

			<div class="side-foot">
				<form method="POST" action="/admin?/logout">
					<button type="submit" class="logout-btn font-mono">Log out</button>
				</form>
			</div>
		</aside>

		<main id="main-content" class="content">
			{@render children()}
		</main>
	</div>
{:else}
	{@render children()}
{/if}

<style>
	.shell {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
	}
	.mobile-bar {
		position: sticky;
		top: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.65rem 1rem;
		background: var(--bg);
		border-bottom: 1px solid var(--line);
	}
	.mobile-title {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.brand {
		font-size: 0.75rem;
		letter-spacing: 0.2em;
		color: var(--accent);
	}
	.crumb {
		font-size: 0.75rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.menu-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 0.85rem;
		border: 1px solid var(--line);
		background: var(--bg);
		color: var(--ink);
		font-size: 0.75rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 40;
		background: color-mix(in srgb, var(--bg) 72%, transparent);
		border: none;
		padding: 0;
	}
	.sidebar {
		position: fixed;
		top: 0;
		left: 0;
		bottom: 0;
		z-index: 50;
		width: 14.5rem;
		background: var(--bg);
		border-right: 1px solid var(--line);
		display: flex;
		flex-direction: column;
		transform: translateX(-100%);
		transition: transform 0.22s ease;
		overflow-y: auto;
	}
	.sidebar.open {
		transform: translateX(0);
	}
	.side-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 1.15rem;
		border-bottom: 1px solid var(--line);
	}
	.site-link {
		font-size: 0.6875rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
		padding: 0.25rem 0;
	}
	.site-link:hover {
		color: var(--accent);
	}
	.nav-groups {
		flex: 1;
		padding: 1rem 0;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}
	.group-label {
		margin: 0 0 0.35rem;
		padding: 0 1.15rem;
		font-size: 0.625rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--ink-dim);
		opacity: 0.75;
	}
	.group-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.nav-link {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.55rem 1.15rem;
		min-height: 2.5rem;
		font-size: 0.75rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
		border-left: 2px solid transparent;
		transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
	}
	.nav-link:hover {
		color: var(--ink);
		background: var(--surface);
	}
	.nav-link.active {
		color: var(--accent);
		border-left-color: var(--accent);
		background: var(--surface);
	}
	.badge-unread {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.35rem;
		height: 1.25rem;
		padding: 0 0.35rem;
		font-size: 0.6875rem;
		background: var(--accent);
		color: var(--bg);
		font-weight: 700;
	}
	.side-foot {
		padding: 0.75rem 1.15rem;
		border-top: 1px solid var(--line);
	}
	.logout-btn {
		width: 100%;
		text-align: left;
		min-height: 2.5rem;
		background: none;
		border: none;
		padding: 0;
		font-size: 0.75rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
		cursor: pointer;
	}
	.logout-btn:hover {
		color: var(--danger);
	}
	.content {
		flex: 1;
		width: 100%;
		max-width: 78rem;
		margin: 0 auto;
		padding: 1.25rem 1rem 5.5rem;
	}
	@media (min-width: 900px) {
		.shell {
			flex-direction: row;
			align-items: stretch;
		}
		.mobile-bar,
		.backdrop {
			display: none;
		}
		.sidebar {
			position: sticky;
			top: 0;
			height: 100dvh;
			flex: 0 0 14.5rem;
			transform: none;
			transition: none;
		}
		.content {
			min-width: 0;
			padding: 2rem 2.25rem 4rem;
		}
	}
</style>
