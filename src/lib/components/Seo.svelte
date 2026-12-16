<script lang="ts">
	import { page } from '$app/state';
	import { SITE_URL, GITHUB_URL, LINKEDIN_URL } from '$lib/site';

	const siteTitle = 'Abdul Jawad Azizi';
	const siteDescription = 'Abdul Jawad Azizi, full stack developer. Work, contact, about and blog.';

	const og = $derived(page.data.og as { title?: string; description?: string; type?: string; image?: string | null; publishedTime?: string; modifiedTime?: string } | undefined);
	const title = $derived(og?.title ?? siteTitle);
	const description = $derived(og?.description ?? siteDescription);
	const path = $derived(page.url.pathname);
	const url = $derived(`${SITE_URL}${path}`);
	const image = $derived(og?.image ?? `${SITE_URL}/og?path=${encodeURIComponent(path)}`);
	const hasCustomImage = $derived(Boolean(og?.image));
	const isBlogPost = $derived(og?.type === 'article' && !page.data.draft && Boolean(og?.publishedTime));
	const skip = $derived(path.startsWith('/admin'));
	const canonical = $derived(!page.error && !page.data.draft);

	const person = {
		'@type': 'Person',
		'@id': `${SITE_URL}#person`,
		name: 'Abdul Jawad Azizi',
		alternateName: ['Abdul Azizi', 'Jawad Azizi'],
		url: SITE_URL,
		image: `${SITE_URL}/portrait.webp`,
		jobTitle: 'Full Stack Developer',
		address: { '@type': 'PostalAddress', addressLocality: 'Jakarta', addressCountry: 'ID' },
		sameAs: [GITHUB_URL, LINKEDIN_URL],
		knowsAbout: ['Full stack development', 'Laravel', 'Vue', 'Edge caching']
	};
	const website = {
		'@type': 'WebSite',
		'@id': `${SITE_URL}#website`,
		name: siteTitle,
		url: SITE_URL,
		publisher: { '@id': `${SITE_URL}#person` }
	};
	const article = $derived(
		isBlogPost
			? {
					'@type': 'BlogPosting',
					'@id': `${url}#article`,
					headline: title,
					description,
					url,
					image,
					datePublished: og?.publishedTime,
					dateModified: og?.modifiedTime ?? og?.publishedTime,
					author: { '@id': `${SITE_URL}#person` },
					publisher: { '@id': `${SITE_URL}#person` },
					mainEntityOfPage: { '@type': 'WebPage', '@id': url }
				}
			: null
	);
	const graph = $derived(path === '/' ? [person, website] : path === '/about' ? [person] : article ? [person, article] : []);
	const jsonLd = $derived(
		graph.length ? JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') : ''
	);
</script>

<svelte:head>
	{#if !skip}
		{#if canonical}
			<link rel="canonical" href={url} />
		{/if}
		<meta property="og:title" content={title} />
		<meta property="og:description" content={description} />
		<meta property="og:type" content={og?.type ?? 'website'} />
		<meta property="og:url" content={url} />
		<meta property="og:image" content={image} />
		{#if !hasCustomImage}
			<meta property="og:image:width" content="1200" />
			<meta property="og:image:height" content="630" />
		{/if}
		{#if isBlogPost}
			<meta property="article:published_time" content={og?.publishedTime} />
			<meta property="article:modified_time" content={og?.modifiedTime ?? og?.publishedTime} />
		{/if}
		<meta name="twitter:card" content="summary_large_image" />
		<link rel="alternate" type="application/rss+xml" title="Abdul Jawad Azizi blog" href="/blog/rss.xml" />
		{#if jsonLd}
			{@html '<script type="application/ld+json">' + jsonLd + '</' + 'script>'}
		{/if}
	{/if}
</svelte:head>
