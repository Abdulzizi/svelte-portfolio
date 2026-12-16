export type Variant = 'text' | 'interests' | 'now' | 'next';
export type Chapter = {
	id: string;
	kicker: string;
	big: string;
	text: string;
	variant: Variant;
	items?: string[];
};

export function parseChapterItem(raw: string): { label: string; detail: string } {
	const pipe = raw.indexOf('|');
	if (pipe >= 0) {
		return { label: raw.slice(0, pipe).trim(), detail: raw.slice(pipe + 1).trim() };
	}
	const dash = raw.indexOf('—');
	if (dash >= 0) {
		return { label: raw.slice(0, dash).trim(), detail: raw.slice(dash + 1).trim() };
	}
	return { label: raw.trim(), detail: '' };
}

export const chapters: Chapter[] = [
	{
		id: 'origin',
		variant: 'text',
		kicker: 'Who I am',
		big: 'Curious by default.',
		text: 'I am Abdul Jawad Azizi, based in Jakarta. Code is how I explore ideas, pry open black boxes, and turn rough thoughts into things people can actually use.'
	},
	{
		id: 'spark',
		variant: 'text',
		kicker: 'The spark',
		big: 'Modding broke the seal.',
		text: 'I was already learning computer science in vocational high school, but it stayed classroom theory until I started hacking and modding a game. The second I realized I could inspect a system and bend its rules, I was hooked.'
	},
	{
		id: 'rabbit-hole',
		variant: 'text',
		kicker: 'CS rabbit hole',
		big: 'Never stopped digging.',
		text: 'That curiosity turned into a habit I never shook. I stopped taking software at face value and started chasing how everything underneath actually ticks — memory, protocols, compilers, tools, and the seams between them.'
	},
	{
		id: 'interests',
		variant: 'interests',
		kicker: 'Interests',
		big: 'Where my head goes.',
		text: 'Today that same itch pulls me toward intelligent tools, thoughtful products, and craft that respects the person on the other side of the screen.',
		items: [
			'AI & Automation | Agents, workflows, and quiet tooling that multiplies what one builder can do.',
			'Developer Tooling | Fast feedback loops, sharp CLIs, and internal tools built with the same care as public ones.',
			'Product Craft | Starting from the human problem, cutting noise, and owning an idea from sketch to ship.',
			'End-to-End Systems | Interfaces, data models, and deploys treated as one connected piece.'
		]
	},
	{
		id: 'craft',
		variant: 'text',
		kicker: 'Product thinking',
		big: 'Make the messy simple.',
		text: 'I care less about chasing hype and more about whether a tool feels effortless at 10 p.m. The best software gets out of your way and lets you finish what you came to do.'
	},
	{
		id: 'now',
		variant: 'now',
		kicker: 'Now',
		big: 'Tinkering in Jakarta.',
		text: 'Building agent workflows, sharpening personal tools, and learning in the open. Off-screen I reset at the gym, on a run, outdoors, or inside a good game.'
	},
	{
		id: 'next',
		variant: 'next',
		kicker: 'Next',
		big: 'Say hello.',
		text: 'Whether you want to talk CS rabbit holes, AI tooling, product craft, or whatever you are building, my inbox is open.'
	}
];
