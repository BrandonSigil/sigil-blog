// Local post editor: `yarn dev`, then open /__editor.
// A rich-text editor on the left writes straight to src/content/blog/<slug>.md, and the real
// page renders on the right. It only hooks into the dev server, so nothing ships with the build.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SLUG = /^[a-z0-9-]+$/;

export default function postEditor() {
	let root = '';
	return {
		name: 'post-editor',
		hooks: {
			'astro:config:done': ({ config }) => {
				root = fileURLToPath(config.root).replace(/\/$/, '');
			},
			'astro:server:setup': ({ server }) => {
				const blogDir = path.join(root, 'src/content/blog');
				const pagePath = fileURLToPath(new URL('./editor.html', import.meta.url));

				server.middlewares.use(async (req, res, next) => {
					const url = new URL(req.url ?? '/', 'http://localhost');
					if (!url.pathname.startsWith('/__editor')) return next();

					const send = (status, body, type = 'application/json') => {
						res.statusCode = status;
						res.setHeader('Content-Type', type);
						res.setHeader('Cache-Control', 'no-store');
						res.end(typeof body === 'string' ? body : JSON.stringify(body));
					};

					try {
						if (url.pathname === '/__editor' || url.pathname === '/__editor/') {
							const html = await readFile(pagePath, 'utf8');
							return send(200, html.replaceAll('%%ROOT%%', root), 'text/html; charset=utf-8');
						}

						if (url.pathname === '/__editor/api/posts') {
							const files = (await readdir(blogDir)).filter((f) => f.endsWith('.md'));
							const posts = await Promise.all(
								files.map(async (f) => {
									const text = await readFile(path.join(blogDir, f), 'utf8');
									const title = text.match(/^title:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? f;
									const date = text.match(/^pubDate:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? '';
									const draft = /^draft:\s*true\s*$/m.test(text);
									return { slug: f.replace(/\.md$/, ''), title, date, draft };
								}),
							);
							posts.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
							return send(200, posts);
						}

						if (url.pathname === '/__editor/api/post') {
							const slug = url.searchParams.get('slug') ?? '';
							if (!SLUG.test(slug)) return send(400, { error: 'bad slug' });
							const file = path.join(blogDir, `${slug}.md`);

							if (req.method === 'GET') return send(200, { text: await readFile(file, 'utf8') });

							if (req.method === 'PUT') {
								const chunks = [];
								for await (const chunk of req) chunks.push(chunk);
								const { text } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
								if (typeof text !== 'string' || !text.startsWith('---')) return send(400, { error: 'missing frontmatter' });
								await readFile(file); // only edit posts that already exist
								await writeFile(file, text);
								return send(200, { ok: true });
							}
						}

						return send(404, { error: 'not found' });
					} catch (err) {
						return send(500, { error: String(err?.message ?? err) });
					}
				});
			},
		},
	};
}
