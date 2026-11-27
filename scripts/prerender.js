const fs = require("fs");
const path = require("path");
const marked = require("marked");
const seo = require("../src/seo.json");

const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");
const nav = ["home", "beratung", "ueber-mich", "kontakt"];
const footer = ["impressum", "datenschutz"];

const escape = value =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const pageUrl = (lang, name) => `${seo.siteUrl}/${lang}/${name}`;

const readJSON = file =>
  JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));

function replaceOnce(html, pattern, replacement) {
  if (!pattern.test(html))
    throw new Error(`Prerender: pattern not found ${pattern}`);
  return html.replace(
    pattern,
    typeof replacement === "function" ? replacement : () => replacement
  );
}

function renderContent(content) {
  if (typeof content === "string") return marked(content);
  return content
    .map(group => {
      let out = "";
      if (group.textcontent) out += marked(group.textcontent);
      if (group.listcontent) {
        out += "<dl>";
        group.listcontent.forEach(({ definitionlist }) => {
          out += `<dt>${definitionlist.title}</dt><dd>${marked(
            definitionlist.desc
          )}</dd>`;
        });
        out += "</dl>";
      }
      return out;
    })
    .join("");
}

function renderBody(lang, name) {
  const labels = readJSON(`src/lang/${lang}.json`);
  const page = seo.pages[name];
  const content = readJSON(
    `content/${page.content}_${lang}/${page.content}_${lang}.json`
  );
  const navKeys = {
    home: "home",
    beratung: "consultation",
    "ueber-mich": "about",
    kontakt: "contact"
  };
  const otherLang = seo.languages.find(l => l !== lang);

  const navLinks = nav
    .map(
      n =>
        `<li><a href="/${lang}/${n}">${escape(labels.nav[navKeys[n]])}</a></li>`
    )
    .join("");
  const footerLinks = footer
    .map(n => `<a href="/${lang}/${n}">${escape(labels.footer[n])}</a>`)
    .join(" ");

  return (
    `<div id="app">` +
    `<h1>${escape(labels.app.title)}</h1>` +
    `<nav><ul>${navLinks}<li><a href="/${otherLang}/${name}" hreflang="${otherLang}">${otherLang.toUpperCase()}</a></li></ul></nav>` +
    `<main><h2>${escape(content.title)}</h2>${renderContent(
      content.content
    )}</main>` +
    `<footer>${footerLinks}</footer>` +
    `</div>`
  );
}

function renderHead(html, lang, name) {
  const meta = seo.pages[name][lang];
  const alternates =
    seo.languages
      .map(
        l => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l, name)}">`
      )
      .join("") +
    `<link rel="alternate" hreflang="x-default" href="${pageUrl(
      seo.defaultLanguage,
      name
    )}">`;

  html = replaceOnce(html, /<html lang="[^"]*">/, `<html lang="${lang}">`);
  html = replaceOnce(
    html,
    /<title>[^<]*<\/title>/,
    `<title>${escape(meta.title)}</title>`
  );
  html = replaceOnce(
    html,
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${escape(meta.description)}">`
  );
  html = replaceOnce(
    html,
    /<meta property="og:title" content="[^"]*">/,
    `<meta property="og:title" content="${escape(meta.title)}">`
  );
  html = replaceOnce(
    html,
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${escape(meta.description)}">`
  );
  html = replaceOnce(
    html,
    /<meta property="og:url" content="[^"]*">/,
    `<meta property="og:url" content="${pageUrl(lang, name)}">`
  );
  return replaceOnce(
    html,
    /<\/head>/,
    `<link rel="canonical" href="${pageUrl(lang, name)}">${alternates}</head>`
  );
}

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");

seo.languages.forEach(lang => {
  fs.mkdirSync(path.join(dist, lang), { recursive: true });
  Object.keys(seo.pages).forEach(name => {
    let html = renderHead(template, lang, name);
    html = replaceOnce(html, /<div id="app"><\/div>/, renderBody(lang, name));
    fs.writeFileSync(path.join(dist, lang, `${name}.html`), html);
  });
});

const sitemapEntries = seo.languages
  .map(lang =>
    Object.keys(seo.pages)
      .map(
        name =>
          `<url><loc>${pageUrl(lang, name)}</loc>` +
          seo.languages
            .map(
              l =>
                `<xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl(
                  l,
                  name
                )}"/>`
            )
            .join("") +
          `</url>`
      )
      .join("\n")
  )
  .join("\n");

fs.writeFileSync(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sitemapEntries}\n</urlset>\n`
);

console.log(
  `Prerendered ${seo.languages.length * Object.keys(seo.pages).length} pages`
);
