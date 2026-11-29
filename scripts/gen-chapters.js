const fs = require("fs");
const path = require("path");

const API = "https://openvertaling.nl/api/endpoints/v1.php";
const KEY = "ov_rozw62zu_aqFFytGvoUXSj0XiNz-WgpJtp7c3dF-egyWLXE6RwZs";

const API_BOOK = {
  genesis: "genesis", exodus: "exodus", leviticus: "leviticus", numbers: "numeri",
  deuteronomy: "deuteronomium", joshua: "jozua", judges: "richteren", ruth: "ruth",
  "1samuel": "1samuel", "2samuel": "2samuel", "1kings": "1koningen", "2kings": "2koningen",
  psalms: "psalmen", proverbs: "spreuken", ecclesiastes: "prediker", isaiah: "jesaja",
  jeremiah: "jeremia", ezekiel: "ezechiel", daniel: "daniel", jonah: "jona",
  micah: "micha", habakkuk: "habakuk", zechariah: "zacharia", malachi: "maleachi",
  matthew: "mattheus", mark: "markus", luke: "lukas", john: "johannes",
  acts: "handelingen", romans: "romeinen", "1corinthians": "1korinthiers",
  "2corinthians": "2korinthiers", galatians: "galaten", ephesians: "efeziers",
  philippians: "filippenzen", hebrews: "hebreeen", james: "jakobus",
  "1peter": "1petrus", "1john": "1johannes", revelation: "openbaring"
};

const TOP = {
  genesis: [1, 2, 3, 12, 22],
  exodus: [3, 20],
  leviticus: [19],
  numbers: [6],
  deuteronomy: [6],
  joshua: [1],
  judges: [6],
  ruth: [1, 4],
  "1samuel": [3, 16, 17],
  "2samuel": [7],
  "1kings": [3, 18],
  "2kings": [5],
  psalms: [1, 19, 23, 27, 34, 37, 42, 46, 51, 84, 90, 91, 100, 103, 119, 139, 145, 150],
  proverbs: [3, 16, 31],
  ecclesiastes: [3],
  isaiah: [6, 9, 40, 53],
  jeremiah: [29, 31],
  ezekiel: [37],
  daniel: [3, 6],
  jonah: [1, 2],
  micah: [6],
  habakkuk: [3],
  zechariah: [14],
  matthew: [5, 6, 7, 11, 25, 28],
  mark: [1, 16],
  luke: [1, 2, 6, 15, 24],
  john: [1, 3, 4, 10, 11, 14, 15, 20],
  acts: [1, 2, 9],
  romans: [1, 5, 8, 12],
  "1corinthians": [13, 15],
  "2corinthians": [5],
  galatians: [5],
  ephesians: [2, 6],
  philippians: [2, 4],
  hebrews: [11],
  james: [1],
  "1peter": [1],
  "1john": [1, 4],
  revelation: [21, 22]
};

const esc = value => String(value ?? "").replace(/[&<>"]/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
}[c]));

async function api(params) {
  const url = new URL(API);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { "X-Api-Key": KEY } });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.result !== "1") {
    throw new Error(data?.message || data?.error || `API-fout (${response.status})`);
  }
  return data;
}

async function retry(fn, attempts = 3) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); } catch (error) { last = error; await new Promise(r => setTimeout(r, 600 * (i + 1))); }
  }
  throw last;
}

function pageHtml({ siteSlug, apiSlug, name, chapter, maxChapter, verses, generated }) {
  const base = "https://sjbijbel.app";
  const url = `${base}/bijbel/${siteSlug}/${chapter}`;
  const title = `${name} ${chapter} – Bijbel lezen in het Nederlands | SJBijbel`;
  const description = `Lees ${name} ${chapter} in het Nederlands (Open Vertaling). Alle ${verses.length} verzen, gratis in je browser. Geen app nodig.`;
  const verseHtml = verses.map(v => `<p class="verse"><span class="vn">${v.verse}</span><span class="vt">${esc(v.text)}</span></p>`).join("\n");
  const href = n => generated.has(n)
    ? `/bijbel/${siteSlug}/${n}`
    : `/lezen?boek=${apiSlug}&hoofdstuk=${n}`;
  const prev = chapter > 1
    ? `<a class="chapnav" href="${href(chapter - 1)}">← ${esc(name)} ${chapter - 1}</a>`
    : `<a class="chapnav" href="/bijbel/${siteSlug}">← Alle hoofdstukken</a>`;
  const next = chapter < maxChapter
    ? `<a class="chapnav" href="${href(chapter + 1)}">${esc(name)} ${chapter + 1} →</a>`
    : `<a class="chapnav" href="/bijbel/${siteSlug}">Alle hoofdstukken →</a>`;
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "SJBijbel", "item": `${base}/` },
          { "@type": "ListItem", "position": 2, "name": "Bijbelboeken", "item": `${base}/bijbelboeken` },
          { "@type": "ListItem", "position": 3, "name": name, "item": `${base}/bijbel/${siteSlug}` },
          { "@type": "ListItem", "position": 4, "name": `${name} ${chapter}`, "item": url }
        ]
      },
      {
        "@type": "WebPage",
        "@id": `${url}#page`,
        "url": url,
        "name": title,
        "description": description,
        "inLanguage": "nl-BE",
        "isPartOf": { "@type": "WebSite", "name": "SJBijbel", "url": `${base}/` },
        "about": { "@type": "Book", "name": name, "inLanguage": "nl" },
        "dateModified": new Date().toISOString().slice(0, 10)
      }
    ]
  });

  return `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" href="/icon" type="image/png">
<link rel="stylesheet" href="/style.css">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(`${name} ${chapter} – Bijbel lezen in het Nederlands`)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${base}/logo.png">
<script type="application/ld+json">${schema}</script>
<style>
.verses{padding:4px 0}
.verse{display:flex;gap:12px;padding:7px 0;border-bottom:1px solid var(--border);line-height:1.75}
.verse:last-child{border-bottom:0}
.vn{flex:0 0 2.2em;text-align:right;color:var(--muted);font-weight:700;font-size:.85rem;padding-top:4px}
.vt{flex:1}
.chapter-nav{display:flex;justify-content:space-between;gap:10px;margin:6px 0 0;flex-wrap:wrap}
.chapnav{display:inline-block;padding:10px 14px;border:1px solid var(--border);border-radius:10px;text-decoration:none;font-weight:600;color:var(--blue)}
.chapnav:hover{background:var(--blue-light)}
</style>
</head>
<body>
<nav class="navbar"><a class="brand" href="/"><div class="brand-logo"><img src="/logo.png" alt="SJB logo"></div><div class="brand-text"><span class="brand-name">SJBijbel</span><span class="brand-subtitle">Bijbelzoeker</span></div></a><div class="nav-badge"><span class="nav-dot"></span> Bijbelboek</div></nav>
<main>
<section class="hero about-hero"><div class="eyebrow"><span class="eyebrow-icon"></span> ${esc(name)} · hoofdstuk ${chapter}</div><h1>${esc(name)} ${chapter}</h1><p class="hero-description">${esc(name)} ${chapter} uit de Open Vertaling (OV). ${verses.length} verzen, gratis in je browser — geen app nodig.</p></section>
<section class="about-content">
<div class="about-card">
<div class="verses">
${verseHtml}
</div>
<div class="chapter-nav">${prev}${next}</div>
</div>
<div class="about-card"><h2>Verder lezen</h2><p><a href="/bijbel/${siteSlug}">Alle hoofdstukken van ${esc(name)}</a> · <a href="/lezen?boek=${apiSlug}&amp;hoofdstuk=${chapter}">Lees ${esc(name)} ${chapter} in de Bijbellezer</a> · <a href="/quest/">Speel SJBquest</a></p></div>
</section>
</main>
<footer><div class="footer-inner"><p>SJBijbel — lees de Bijbel in <a class="bible-link" href="/lezen">onze lezer</a>. Bijbeltekst: Open Vertaling (OV), CC0.</p><div class="footer-links"><a href="/">Zoeken</a><a href="/bijbelboeken">Bijbelboeken</a><a href="/quest/">SJBquest</a><a href="/about.html">Over ons</a><a href="/privacy.html">Privacy</a></div></div></footer>
</body>
</html>`;
}

(async () => {
  const booksData = await api({ req: "books" });
  const byApiSlug = new Map(booksData.books.map(book => [book.slug, book]));
  let total = 0;

  for (const [siteSlug, chapters] of Object.entries(TOP)) {
    const apiSlug = API_BOOK[siteSlug];
    const book = byApiSlug.get(apiSlug);
    if (!apiSlug || !book) {
      console.warn(`overslaan: ${siteSlug} (${apiSlug})`);
      continue;
    }
    const dir = path.join("bijbel", siteSlug);
    fs.mkdirSync(dir, { recursive: true });
    const maxChapter = book.chapters.length;
    const generated = new Set(chapters);

    for (const chapter of chapters) {
      const data = await retry(() => api({ req: "chapter", book: apiSlug, chapter }));
      const verses = data.verses.map(v => ({ verse: v.verse, text: v.text }));
      const html = pageHtml({ siteSlug, apiSlug, name: book.name, chapter, maxChapter, verses, generated });
      fs.writeFileSync(path.join(dir, `${chapter}.html`), html);
      total++;
      console.log(`${book.name} ${chapter} (${verses.length} verzen)`);
      await new Promise(r => setTimeout(r, 120));
    }
  }

  console.log(`\nKlaar: ${total} hoofdstukpagina's.`);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
