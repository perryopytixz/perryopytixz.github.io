# Pengyu Zhu

An English academic homepage made with HTML and CSS. Its theme, **Ivory & Pine**, pairs
a warm off-white background with dark green links and serif headings.

- Edit `docs/index.html` to update the profile, research interests, or education summary.
- Edit `docs/style.css` to adjust the layout or typography.
- Store public images and files in `docs/assets/`.

Preview the site with Node.js 22.12 or newer and Python.

```sh
npm ci --ignore-scripts
npm run build:preview
python -m http.server 8836 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8836/> in a browser. Run `npm run build:preview` after editing content.

## Blog and publications

Add one Markdown file per blog post under `content/blog/`. Its filename becomes the post URL.
Use lowercase letters, digits, and hyphens in the filename. Start each post with a title and date.

```markdown
---
title: My post title
date: 2026-12-09
---

Write the post here. Use $x^2$ for inline math.

$$
\nabla f(x) = 0
$$
```

The Blog page lists posts newest first. Each post has its own Giscus discussion linked to its URL
slug. Keep that slug stable once the post is published.
Edit `scripts/giscus-ivory-pine.css` to change the appearance of the comment section.
Set `draft: true` in the front matter to show a post only in preview builds. The homepage
automatically shows up to three recent posts followed by two recent publications from non-draft
entries.

Blog posts show the word count and estimated reading time for the prose. Edit
`content/reading-speed.json` to set the rates for words and Chinese characters per minute.
The site adds the estimated times for both counts and rounds up to a whole minute.

Edit the Markdown files in `content/publications/` to update paper titles, authors, dates, links,
and full pages. The existing paper is an example. Its Markdown body starts with the abstract
and can include further sections, images, links, and formulas.

The footer uses [Hits](https://hits.sh/) for its shared page view count. The counter carries
over 520 views from the former homepage. Local previews display this starting value, and page
loads on `perryopytixz.github.io` are counted by Hits.

The GitHub Pages source is **GitHub Actions**. The publishing workflow builds the site and
publishes `dist/` after site changes are pushed to `main`.
