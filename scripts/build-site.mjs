import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { katex } from '@mdit/plugin-katex';
import MarkdownIt from 'markdown-it';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const includeDrafts = process.argv.includes('--drafts');
const themeFile = new URL('giscus-ivory-pine.css', import.meta.url);
const giscusTheme = 'data:text/css;base64,' + (await readFile(themeFile)).toString('base64');
const markdown = new MarkdownIt().use(katex, { delimiters: 'all', throwOnError: true });
const { escapeHtml } = markdown.utils;
const categories = ['Optimization', 'Robotics'];
const month = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const day = new Intl.DateTimeFormat('en', {
  month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const { wordsPerMinute, chineseCharactersPerMinute } = JSON.parse(
  await readFile(join(root, 'content', 'reading-speed.json'), 'utf8'),
);
if (![wordsPerMinute, chineseCharactersPerMinute].every((speed) =>
  Number.isFinite(speed) && speed > 0
)) {
  throw new Error('Reading speeds must be positive numbers in content/reading-speed.json.');
}
const wordSegmenter = new Intl.Segmenter('en', { granularity: 'word' });

function readingStats(tokens) {
  const text = tokens.filter((token) => token.type === 'inline').map((token) =>
    token.children.map((child) => {
      if (child.type === 'text') return child.content;
      return child.nesting === 0 ? ' ' : '';
    }).join('')
  ).join(' ');
  const chineseCharacters = (text.match(/\p{Script=Han}/gu) ?? []).length;
  const otherText = text.replace(/\p{Script=Han}/gu, ' ');
  const words = [...wordSegmenter.segment(otherText)].filter((part) => part.isWordLike).length;
  const minutes = Math.ceil(words / wordsPerMinute + chineseCharacters / chineseCharactersPerMinute);
  return { words, chineseCharacters, minutes };
}

async function readEntries(section) {
  const directory = join(root, 'content', section);
  const files = (await readdir(directory)).filter((file) => file.endsWith('.md'));
  const entries = await Promise.all(files.map(async (file) => {
    const slug = file.slice(0, -3);
    const source = await readFile(join(directory, file), 'utf8');
    const frontMatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !frontMatter) {
      throw new Error(`${file} needs a lowercase URL slug and YAML front matter.`);
    }

    const entry = parse(frontMatter[1]);
    if (entry?.draft === true && !includeDrafts) {
      return null;
    }
    const date = new Date(entry?.date);
    if (typeof entry?.title !== 'string' || !entry.title.trim()
        || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)
        || Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== entry.date) {
      throw new Error(`${file} needs a title and a date in YYYY-MM-DD format.`);
    }
    if (section === 'publications' && (
      !categories.includes(entry.category) || !Array.isArray(entry.authors)
      || !entry.authors.length || entry.authors.some((author) => typeof author !== 'string')
      || !entry.links || !Object.entries(entry.links).length
      || Object.values(entry.links).some((url) => typeof url !== 'string' || !/^https:\/\//.test(url))
    )) {
      throw new Error(`${file} needs a publication category, authors, and HTTPS paper links.`);
    }

    try {
      const env = {};
      const tokens = markdown.parse(source.slice(frontMatter[0].length), env);
      return {
        ...entry,
        slug,
        body: markdown.renderer.render(tokens, markdown.options, env),
        reading: section === 'blog' ? readingStats(tokens) : undefined,
      };
    } catch (error) {
      throw new Error(`Could not render ${file}`, { cause: error });
    }
  }));
  return entries.filter(Boolean).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

function page(title, main, { depth = 0, active, article = false } = {}) {
  const base = '../'.repeat(depth);
  const links = [
    ['About', 'index.html'], ['Publications', 'publications.html'],
    ['Blog', 'blog/'],
  ].map(([label, href]) =>
    `      <a href="${base}${href}"${active === label ? ' aria-current="page"' : ''}>${label}</a>`
  ).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · Pengyu Zhu</title>
  <link rel="icon" href="${base}assets/avatar.jpg" type="image/jpeg">
  <link rel="stylesheet" href="${base}style.css?v=6">
  ${article ? `<link rel="stylesheet" href="${base}assets/katex/katex.min.css">` : ''}
  <script src="${base}site-views.js?v=2" defer></script>
</head>
<body>
  <header class="site-header">
    <nav class="page-width" aria-label="Main navigation">
${links}
    </nav>
  </header>
  <main class="page-width subpage">
${main}
  </main>
  <footer class="site-footer page-width">
    <div class="footer-meta">
      <p class="copyright">© 2026 Pengyu Zhu · Ivory &amp; Pine</p>
      <span class="site-views" data-site-views hidden></span>
    </div>
  </footer>
</body>
</html>
`;
}

function paperLinks(links) {
  return `<ul class="links" aria-label="Paper links">
    ${Object.entries(links).map(([label, url]) =>
      `<li><a href="${escapeHtml(url)}">${escapeHtml(label)}</a></li>`).join('\n    ')}
  </ul>`;
}

function paperMetadata(paper) {
  return `<p class="authors">${paper.authors.map((name) =>
    name === 'Pengyu Zhu' ? '<strong>Pengyu Zhu</strong>' : escapeHtml(name)
  ).join(', ')}</p>
  <p class="publication-details">${paper.venue ? `${escapeHtml(paper.venue)} · ` : ''}
    <time datetime="${paper.date}">${month.format(new Date(paper.date))}</time>${paper.note
      ? `<br>${escapeHtml(paper.note)}` : ''}</p>`;
}

function comments(slug) {
  return `<section class="article-comments" aria-labelledby="comments-heading">
    <h2 id="comments-heading">Comments</h2>
    <script src="https://giscus.app/client.js"
      data-repo="perryopytixz/perryopytixz.github.io"
      data-repo-id="R_kgDOQtIvGQ"
      data-category="General"
      data-category-id="DIC_kwDOQtIvGc4C0H18"
      data-mapping="specific"
      data-term="blog/${slug}"
      data-strict="1"
      data-reactions-enabled="1"
      data-emit-metadata="0"
      data-input-position="top"
      data-theme="${giscusTheme}"
      data-lang="en"
      data-loading="lazy"
      crossorigin="anonymous" async></script>
  </section>`;
}

function postMetadata(post) {
  const { words, chineseCharacters, minutes } = post.reading;
  const counts = [];
  if (words || !chineseCharacters) counts.push(`${words} word${words === 1 ? '' : 's'}`);
  if (chineseCharacters) {
    counts.push(`${chineseCharacters} Chinese character${chineseCharacters === 1 ? '' : 's'}`);
  }
  return `<time datetime="${post.date}">${day.format(new Date(post.date))}</time>
    · ${counts.join(' + ')} · ${minutes} min read`;
}

function entryList(entries, base, metadata) {
  return `<ul class="blog-list">${entries.map((entry) =>
    `<li><a href="${base}${entry.slug}/">${escapeHtml(entry.title)}</a>
    <span class="entry-meta">${metadata(entry)}</span></li>`
  ).join('\n')}</ul>`;
}

function recentSection(id, title, list) {
  return `<section aria-labelledby="${id}">
      <h2 id="${id}">${title}</h2>
      ${list}
    </section>`;
}

const [posts, papers, homepage] = await Promise.all([
  readEntries('blog'), readEntries('publications'), readFile(join(root, 'docs', 'index.html'), 'utf8'),
]);
const files = new Map();
const recentPapers = papers.filter((paper) => paper.draft !== true).slice(0, 2);
const recentPosts = posts.filter((post) => post.draft !== true).slice(0, 3);
const recentSections = [];
if (recentPosts.length) {
  recentSections.push(recentSection('recent-posts', 'Recent Posts',
    entryList(recentPosts, 'blog/', postMetadata)));
}
if (recentPapers.length) {
  recentSections.push(recentSection('recent-publications', 'Recent Publications',
    entryList(recentPapers, 'publications/', (paper) =>
      `<time datetime="${paper.date}">${paper.date.slice(0, 4)}</time>`)));
}
const recentContent = recentSections.length
  ? `<div class="recent-content">\n    ${recentSections.join('\n    ')}\n    </div>`
  : '';
files.set('index.html', homepage.replace('<!-- recent-content -->', () => recentContent));

const postList = posts.length ? entryList(posts, '', postMetadata) : '<p>No posts yet.</p>';
files.set('blog/index.html', page('Blog', `<h1>Blog</h1>\n${postList}`, { depth: 1, active: 'Blog' }));

for (const post of posts) {
  files.set(`blog/${post.slug}/index.html`, page(post.title, `<article class="article-page">
    <h1>${escapeHtml(post.title)}</h1>
    <p class="publication-details">${postMetadata(post)}</p>
    <div class="article-body">${post.body}</div>
  </article>
  ${comments(post.slug)}`, { depth: 2, article: true }));
}

const paperGroups = categories.map((category) => {
  const heading = `${category.toLowerCase()}-heading`;
  const entries = papers.filter((paper) => paper.category === category).map((paper) =>
    `<article class="publication-entry">
      <h3><a href="publications/${paper.slug}/">${escapeHtml(paper.title)}</a></h3>
      ${paperMetadata(paper)}
      ${paper.links.PDF ? paperLinks({ PDF: paper.links.PDF }) : ''}
    </article>`
  );
  return `<section class="publication-group" aria-labelledby="${heading}">
    <h2 id="${heading}">${category}</h2>
    ${entries.length ? entries.join('\n') : '<p class="publication-empty">Coming soon.</p>'}
  </section>`;
}).join('\n');
files.set('publications.html', page('Publications', `<h1>Publications</h1>\n${paperGroups}`, {
  active: 'Publications',
}));

for (const paper of papers) {
  files.set(`publications/${paper.slug}/index.html`, page(paper.title, `<article class="article-page">
    <h1>${escapeHtml(paper.title)}</h1>
    ${paperMetadata(paper)}
    ${paperLinks(paper.links)}
    <div class="article-body">${paper.body}</div>
  </article>`, { depth: 2, article: true }));
}

const output = resolve(root, 'dist');
const stage = await mkdtemp(join(root, '.site-build-'));
if (dirname(stage) !== dirname(output) || dirname(output) !== resolve(root)) {
  throw new Error('Build directories must be inside the site repository.');
}
try {
  await cp(join(root, 'docs'), stage, { recursive: true });
  const katexAssets = join(stage, 'assets', 'katex');
  const katexPackage = join(root, 'node_modules', 'katex');
  await mkdir(katexAssets, { recursive: true });
  for (const directory of new Set([...files.keys()].map(dirname))) {
    await mkdir(join(stage, directory), { recursive: true });
  }
  await Promise.all([
    cp(join(katexPackage, 'dist', 'fonts'), join(katexAssets, 'fonts'), { recursive: true }),
    cp(join(katexPackage, 'dist', 'katex.min.css'), join(katexAssets, 'katex.min.css')),
    cp(join(katexPackage, 'LICENSE'), join(katexAssets, 'LICENSE')),
    ...[...files].map(([name, html]) => writeFile(join(stage, name), html)),
  ]);
  await rm(output, { recursive: true, force: true });
  await rename(stage, output);
} finally {
  await rm(stage, { recursive: true, force: true });
}

console.log(`Built ${posts.length} blog post(s) and ${papers.length} publication(s) in dist/.`);
