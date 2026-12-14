import type { CollectionEntry } from 'astro:content';
import { inferCategory, type PostCategory } from './music';

export type ArtifactVariant =
	| 'folder'
	| 'torn'
	| 'zine'
	| 'receipt'
	| 'vinyl'
	| 'poster'
	| 'sticker'
	| 'contact'
	| 'photo'
	| 'duet';

export type ArtifactPalette = 'kraft' | 'sage' | 'ink' | 'ochre' | 'coral' | 'slate' | 'cream';

export type BadgeTone = 'nmf' | 'pick' | 'list' | 'radar' | 'index' | 'about' | 'review';

export interface PostArtifactSpec {
	variant: ArtifactVariant;
	titleLines: string[];
	accentLine?: string;
	stampText?: string[];
	kicker: string;
	palette: ArtifactPalette;
	badgeLabel: string;
	badgeTone: BadgeTone;
}

const SHORT_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function badgeForCategory(cat: PostCategory): { label: string; tone: BadgeTone } {
	switch (cat) {
		case 'nmf':
			return { label: 'NMF', tone: 'nmf' };
		case 'review':
			return { label: 'Review', tone: 'review' };
		case 'list':
			return { label: 'Best Of', tone: 'list' };
		case 'news':
			return { label: 'Wire', tone: 'radar' };
		default:
			return { label: 'Feature', tone: 'about' };
	}
}

function hashSeed(str: string): number {
	let h = 0;
	for (let i = 0; i < str.length; i++) {
		h = (h * 31 + str.charCodeAt(i)) >>> 0;
	}
	return h;
}

function formatNmfTitleLines(post: CollectionEntry<'blog'>): {
	lines: string[];
	accent: string;
	stamp: string[];
} {
	const d = post.data.pubDate;
	const mon = SHORT_MONTHS[d.getMonth()] ?? 'NMF';
	const day = d.getDate();
	const yr = String(d.getFullYear()).slice(-2);

	if (/quiet weeks/i.test(post.data.title)) {
		return {
			lines: ['QUIET', 'WEEKS', `${mon} '${yr}`],
			accent: 'NOTES',
			stamp: ['SIGIL', `ISSUE '${yr}`, 'ARCHIVE'],
		};
	}

	return {
		lines: ['NEW', 'MUSIC', 'FRIDAY'],
		accent: `${mon} ${day}`,
		stamp: ['SIGIL', `${mon} '${yr}`, 'CRATE'],
	};
}

function splitTitleIntoPunchyLines(title: string): { lines: string[]; accent?: string } {
	const words = title.toUpperCase().split(/\s+/).filter(Boolean);
	if (words.length <= 2) {
		return { lines: [words[0] ?? 'SIGIL'], accent: words[1] };
	}
	if (words.length <= 4) {
		return {
			lines: [words.slice(0, 2).join(' '), words.slice(2, -1).join(' ')].filter(Boolean),
			accent: words[words.length - 1],
		};
	}
	return {
		lines: [words.slice(0, 2).join(' '), words.slice(2, 4).join(' ')],
		accent: words.slice(4, 6).join(' '),
	};
}

export function getPostArtifactSpec(
	post: CollectionEntry<'blog'>,
	hasCovers: boolean,
	overrideVariant?: ArtifactVariant,
): PostArtifactSpec {
	const cat = inferCategory(post);
	const { label: badgeLabel, tone: badgeTone } = badgeForCategory(cat);
	const d = post.data.pubDate;
	const mon = SHORT_MONTHS[d.getMonth()] ?? 'NMF';
	const yr = d.getFullYear();

	if (cat === 'list') {
		const { lines, accent } = splitTitleIntoPunchyLines(post.data.title);
		return {
			variant: overrideVariant ?? 'torn',
			titleLines: accent ? [...lines, accent] : lines,
			accentLine: accent,
			stampText: ['SIGIL', `${yr}`, 'BEST OF'],
			kicker: `YEAR-END // ${yr}`,
			palette: 'ink',
			badgeLabel,
			badgeTone,
		};
	}

	if (/quiet weeks/i.test(post.data.title) || !hasCovers) {
		const nmf = formatNmfTitleLines(post);
		return {
			variant: overrideVariant ?? 'folder',
			titleLines: nmf.lines,
			accentLine: nmf.accent,
			stampText: nmf.stamp,
			kicker: `ARCHIVE // ${mon} ${yr}`,
			palette: 'kraft',
			badgeLabel,
			badgeTone,
		};
	}

	if (cat === 'nmf') {
		const nmf = formatNmfTitleLines(post);
		const seed = hashSeed(post.id);
		const cycle: ArtifactVariant[] = ['zine', 'vinyl', 'poster', 'folder', 'receipt', 'sticker'];
		const palettes: ArtifactPalette[] = ['kraft', 'sage', 'ink', 'ochre', 'slate', 'coral'];

		let picked: ArtifactVariant = cycle[seed % cycle.length];
		let palette: ArtifactPalette = palettes[seed % palettes.length];
		if (post.id === 'nmf-may-8') {
			picked = 'zine';
			palette = 'sage';
		} else if (post.id === 'nmf-may-1') {
			picked = 'poster';
			palette = 'ink';
		} else if (post.id === 'nmf-april-24') {
			picked = 'contact';
			palette = 'cream';
		} else if (post.id === 'nmf-jun-14-2024') {
			picked = 'vinyl';
			palette = 'sage';
		} else if (post.id === 'nmf-may-31-2024') {
			picked = 'folder';
			palette = 'kraft';
		} else if (post.id === 'nmf-may-24-2024') {
			picked = 'receipt';
			palette = 'cream';
		} else if (post.id === 'nmf-may-17-2024') {
			picked = 'sticker';
			palette = 'ink';
		}

		return {
			variant: overrideVariant ?? picked,
			titleLines: nmf.lines,
			accentLine: nmf.accent,
			stampText: nmf.stamp,
			kicker: `NMF // ${mon} ${d.getDate()}, ${yr}`,
			palette,
			badgeLabel,
			badgeTone,
		};
	}

	const { lines, accent } = splitTitleIntoPunchyLines(post.data.title);
	return {
		variant: overrideVariant ?? (hasCovers ? 'vinyl' : 'folder'),
		titleLines: lines,
		accentLine: accent,
		stampText: ['SIGIL', `${yr}`, 'REVIEW'],
		kicker: post.data.artist ? post.data.artist.toUpperCase() : `SIGIL // ${yr}`,
		palette: 'kraft',
		badgeLabel,
		badgeTone,
	};
}
