// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import postEditor from './src/integrations/post-editor/index.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://sigil.studio',
	trailingSlash: 'never',
	integrations: [mdx(), sitemap(), postEditor()],
	redirects: {
		'/releases': '/calendar',
		'/crate': '/albums',
	},
});
