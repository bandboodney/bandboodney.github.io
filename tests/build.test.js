const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const SITE = path.join(__dirname, "..", "_site");
const read = (p) => fs.readFileSync(path.join(SITE, p), "utf8");

test("assets and scanner pass through to preserved paths", () => {
  assert.ok(fs.existsSync(path.join(SITE, "assets/css/styles.css")), "styles.css");
  assert.ok(fs.existsSync(path.join(SITE, "assets/css/legal.css")), "legal.css");
  assert.ok(fs.existsSync(path.join(SITE, "assets/js/order.js")), "order.js");
  assert.ok(fs.existsSync(path.join(SITE, "assets/fonts/fonts.css")), "fonts.css");
  assert.ok(fs.existsSync(path.join(SITE, "assets/vendor/html5-qrcode.min.js")), "vendor");
  assert.ok(fs.existsSync(path.join(SITE, "assets/img/poster-2026-07-04.jpg")), "poster");
  assert.ok(fs.existsSync(path.join(SITE, "assets/img/boodney-logo.jpg")), "logo");
  assert.strictEqual(fs.existsSync(path.join(SITE, "scanner.html")), true, "/scanner.html preserved");
  assert.ok(fs.existsSync(path.join(SITE, "CNAME")), "CNAME");
  assert.ok(fs.existsSync(path.join(SITE, "favicon.ico")), "favicon.ico at root");
});

test("scanner is not double-emitted as a template", () => {
  assert.strictEqual(
    fs.existsSync(path.join(SITE, "tools/scanner/index.html")),
    false,
    "scanner should only exist at /scanner.html, not /tools/scanner/"
  );
});

test("all language pages are generated at preserved URLs", () => {
  for (const f of ["index.html", "en.html", "de.html", "uk.html"]) {
    assert.ok(fs.existsSync(path.join(SITE, f)), f + " missing");
  }
});

test("RU homepage announces the upcoming 22 January 2027 concert", () => {
  const html = read("index.html");
  assert.match(html, /<html lang="ru">/);
  assert.match(html, /<title>Band Boodney - 22 января 2027, München<\/title>/);
  assert.match(html, /<h1>22 января<br \/><span class="year">2027<\/span><\/h1>/);
  assert.match(html, /Площадка/);
  assert.match(html, /Kulturzentrum Gorod - GIK e\.V\./);
  assert.match(html, /Arnulfstraße 197, 80634 München/);
  assert.match(html, /Начало в 20:00/);
  // the band announces only the start time — no doors-open line
  assert.doesNotMatch(html, /Открытие дверей/);
  assert.match(html, /<div class="price">25&thinsp;€<\/div>/);
  // real ticket-order flow (not the between-gigs subscribe form)
  assert.match(html, /data-open-order>Заказать билеты</);
  assert.match(html, /<input type="number" name="tickets"/);
  assert.match(html, /mailto:bandboodney@gmail\.com/);
  assert.doesNotMatch(html, /Подписаться на новости|Следующий концерт — скоро/);
});

test("event without its own poster shows the band logo as the hero image", () => {
  const html = read("index.html");
  assert.match(html, /<img class="poster" src="\/assets\/img\/boodney-logo\.jpg" alt="Логотип группы Boodney" \/>/);
  assert.match(html, /property="og:image" content="https:\/\/boodney\.band\/assets\/img\/boodney-logo\.jpg"/);
});

test("the hero image each language page references exists in the build", () => {
  for (const f of ["index.html", "en.html", "de.html", "uk.html"]) {
    const m = read(f).match(/<img class="poster" src="\/([^"]+)"/);
    assert.ok(m, f + " has a hero image");
    assert.ok(fs.existsSync(path.join(SITE, m[1])), `${f}: ${m[1]} missing from _site`);
  }
});

test("EN and DE pages render their own language", () => {
  const en = read("en.html");
  assert.match(en, /<html lang="en">/);
  assert.match(en, /<title>Band Boodney - January 22 2027, München<\/title>/);
  assert.match(en, /Starts at 20:00/);
  assert.match(en, /Order tickets/);
  assert.doesNotMatch(en, /Doors open/);
  const de = read("de.html");
  assert.match(de, /<html lang="de">/);
  assert.match(de, /<title>Band Boodney - 22\. Januar 2027, München<\/title>/);
  assert.match(de, /Veranstaltungsort/);
  assert.match(de, /Beginn um 20:00/);
  assert.doesNotMatch(de, /Einlass/);
});

test("UK page renders Ukrainian labels and localized date", () => {
  const html = read("uk.html");
  assert.match(html, /<html lang="uk">/);
  assert.match(html, /<title>Band Boodney - 22 січня 2027, München<\/title>/);
  assert.match(html, /Локація/);
  assert.match(html, /Замовити квитки/);
  assert.match(html, /Початок о 20:00/);
  assert.doesNotMatch(html, /Відкриття дверей/);
  assert.match(html, /window\.OrderLang = 'uk'/);
});

test("Ukrainian switcher shows 'UA' label but keeps technical code 'uk'", () => {
  const html = read("uk.html");
  // Visible switcher label is UA (avoids UK = United Kingdom confusion)...
  assert.match(html, /lang="uk" hreflang="uk">UA</);
  // ...while the SEO-critical codes stay the valid ISO 639-1 'uk'.
  assert.match(html, /<html lang="uk">/);
  assert.match(html, /<link rel="alternate" hreflang="uk" href="https:\/\/boodney\.band\/uk\.html"/);
  assert.doesNotMatch(html, /hreflang="ua"/);
});

test("latest past show's setlist (July 2026) renders inside the setlist modal", () => {
  const html = read("index.html");
  assert.match(html, /id="setlistModal"/);
  assert.match(html, /Сетлист · июль 2026/);
  // "Пошлая Молли" is only in the July setlist and must appear after the
  // setlist modal opening (i.e. inside it).
  assert.match(html, /id="setlistModal"[\s\S]*Пошлая Молли/);
  assert.match(html, /Taylor Swift - Romeo &amp; Juliet/); // Nunjucks autoescapes &
  assert.doesNotMatch(html, /Сетлист · январь 2026/);
});

test("order i18n is injected per language", () => {
  assert.match(read("index.html"), /window\.OrderLang = 'ru'/);
  assert.match(read("de.html"), /window\.OrderLang = 'de'/);
  assert.match(read("de.html"), /Senden\.\.\./);
});

test("sitemap.xml lists every language URL and the legal pages", () => {
  const xml = read("sitemap.xml");
  assert.match(xml, /<loc>https:\/\/boodney\.band\/<\/loc>/);
  for (const p of ["en.html", "de.html", "uk.html", "impressum.html", "datenschutz.html"]) {
    assert.match(xml, new RegExp(`<loc>https://boodney\\.band/${p.replace(".", "\\.")}</loc>`));
  }
  assert.match(xml, /hreflang="uk"/);
  assert.match(xml, /hreflang="x-default"/);
});

test("robots.txt points at the sitemap and blocks the scanner", () => {
  const txt = read("robots.txt");
  assert.match(txt, /Sitemap: https:\/\/boodney\.band\/sitemap\.xml/);
  assert.match(txt, /Disallow: \/scanner\.html/);
});

test("each language page carries a self-canonical, hreflang and OG image", () => {
  const cases = [
    ["index.html", "https://boodney.band/"],
    ["en.html", "https://boodney.band/en.html"],
    ["de.html", "https://boodney.band/de.html"],
    ["uk.html", "https://boodney.band/uk.html"],
  ];
  for (const [file, canonical] of cases) {
    const html = read(file);
    assert.match(html, new RegExp(`<link rel="canonical" href="${canonical.replace(/\//g, "\\/")}"`), file + " canonical");
    assert.match(html, /<link rel="alternate" hreflang="x-default"/, file + " x-default");
    assert.match(html, /property="og:image" content="https:\/\/boodney\.band\/assets\/img\//, file + " og:image");
    assert.match(html, /name="twitter:card" content="summary_large_image"/, file + " twitter card");
  }
});

test("language switcher links to clean canonical URLs, never /index.html", () => {
  for (const f of ["index.html", "en.html", "de.html", "uk.html"]) {
    const html = read(f);
    // the RU switcher link must target "/" (the canonical), not the canonicalized "/index.html"
    assert.match(html, /<a href="\/" [^>]*hreflang="ru">/, f + " RU link points to /");
    assert.doesNotMatch(html, /href="\/index\.html"/, f + " must not link to /index.html");
  }
});

test("legal pages link home to / (root), never index.html", () => {
  for (const f of ["impressum.html", "datenschutz.html"]) {
    const html = read(f);
    assert.match(html, /<a href="\/" [^>]*>Zurück zur Startseite<\/a>/, f + " home link is /");
    assert.doesNotMatch(html, /href="index\.html"|href="\/index\.html"/, f + " no index.html link");
  }
});

test("no generated page links to index.html (only the clean canonical / )", () => {
  // Global guard: index.html is the RU homepage's *file*, but its canonical URL
  // is "/". Any href targeting index.html (bare or rooted) is a canonicalized,
  // non-indexable link that Semrush flags. Scan every emitted .html exhaustively
  // so a stray link anywhere fails the build, not just the spots we hand-listed.
  const htmlFiles = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) htmlFiles.push(full);
    }
  })(SITE);
  assert.ok(htmlFiles.length > 0, "found HTML to scan");

  const offenders = [];
  const linkRe = /(?:href|src)\s*=\s*["']([^"']*)["']/gi;
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    let m;
    while ((m = linkRe.exec(html)) !== null) {
      const url = m[1];
      // strip any query/fragment, then flag links whose path ends in index.html
      const pathPart = url.split(/[?#]/)[0];
      if (/(^|\/)index\.html$/.test(pathPart)) {
        offenders.push(`${path.relative(SITE, file)} -> ${url}`);
      }
    }
  }
  assert.deepStrictEqual(offenders, [], "links to index.html found:\n" + offenders.join("\n"));
});

test("each language page embeds valid MusicEvent JSON-LD for the upcoming show", () => {
  const cases = [
    ["index.html", "ru", "https://boodney.band/"],
    ["en.html", "en", "https://boodney.band/en.html"],
    ["de.html", "de", "https://boodney.band/de.html"],
    ["uk.html", "uk", "https://boodney.band/uk.html"],
  ];
  for (const [file, code, url] of cases) {
    const m = read(file).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(m, file + " has a JSON-LD block");
    const ld = JSON.parse(m[1]); // throws if malformed
    assert.strictEqual(ld["@type"], "MusicEvent", file + " @type");
    assert.strictEqual(ld.url, url, file + " url is canonical");
    assert.strictEqual(ld.inLanguage, code, file + " inLanguage");
    // January is CET (+01:00), not CEST — exercises the DST-aware offset
    assert.strictEqual(ld.startDate, "2027-01-22T20:00:00+01:00", file + " startDate");
    assert.ok(!("doorTime" in ld), file + " no doorTime when doorsOpen is unset");
    assert.strictEqual(ld.location.name, "Kulturzentrum Gorod - GIK e.V.", file + " venue");
    assert.strictEqual(ld.location.address.addressLocality, "München", file + " locality");
    assert.strictEqual(ld.offers.price, "25", file + " price");
    assert.strictEqual(ld.offers.priceCurrency, "EUR", file + " currency");
    assert.deepStrictEqual(ld.image, ["https://boodney.band/assets/img/boodney-logo.jpg"], file + " image");
  }
});

test("every language page links Instagram and TikTok", () => {
  for (const f of ["index.html", "en.html", "de.html", "uk.html"]) {
    const html = read(f);
    assert.match(html, /href="https:\/\/www\.instagram\.com\/boodney_official\/"/, f + " instagram");
    assert.match(html, /href="https:\/\/www\.tiktok\.com\/@boodney_official"/, f + " tiktok");
  }
});

test("every page references the favicon", () => {
  for (const f of ["index.html", "en.html", "de.html", "uk.html", "impressum.html", "datenschutz.html"]) {
    assert.match(read(f), /<link rel="icon" href="\/favicon\.ico"/, f + " favicon link");
  }
});

test("scanner is excluded from indexing", () => {
  assert.match(read("scanner.html"), /<meta name="robots" content="noindex, nofollow">/);
});

test("legal pages carry self-canonical and OG tags", () => {
  assert.match(read("impressum.html"), /<link rel="canonical" href="https:\/\/boodney\.band\/impressum\.html">/);
  assert.match(read("datenschutz.html"), /property="og:url" content="https:\/\/boodney\.band\/datenschutz\.html"/);
});

test("legal pages keep their URLs and load relocated css", () => {
  const imp = read("impressum.html");
  assert.match(imp, /Impressum/);
  assert.match(imp, /\/assets\/css\/legal\.css/);
  const ds = read("datenschutz.html");
  assert.match(ds, /Datenschutz/);
  assert.match(ds, /\/assets\/css\/legal\.css/);
});

test("legal pages adopt the dark theme and self-hosted Inter font", () => {
  const css = fs.readFileSync(path.join(SITE, "assets/css/legal.css"), "utf8");
  assert.match(css, /background:\s*var\(--bg\)/, "body uses --bg");
  assert.match(css, /--bg:\s*#0a0a0a/, "dark background token");
  assert.match(css, /font-family:\s*"Inter"/, "Inter font");
  for (const f of ["impressum.html", "datenschutz.html"]) {
    const html = read(f);
    assert.match(html, /\/assets\/fonts\/fonts\.css/, f + " loads Inter");
    assert.doesNotMatch(html, /bg-white|text-gray-800/, f + " drops light-theme classes");
  }
});
