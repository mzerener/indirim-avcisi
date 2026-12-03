const SOURCES = {
  instagram: { label: "Instagram", site: "site:instagram.com" },
  x: { label: "X", site: "(site:x.com OR site:twitter.com)" },
  dh: { label: "DonanımHaber", site: "site:forum.donanimhaber.com" }
};

function decodeHtml(value = "") {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function clean(value = "") {
  return decodeHtml(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function extractCode(text) {
  const patterns = [
    /(?:kupon|indirim|promo|promosyon)\s*(?:kodu)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9_-]{3,19})/i,
    /\b(?:kod|code)\s*[:\-]\s*([A-Z0-9][A-Z0-9_-]{3,19})/i
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].toUpperCase();
  }
  return null;
}

function getAttribute(tag, name) {
  const match = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(['\"])(.*?)\\1", "i"));
  return match ? decodeHtml(match[2]) : "";
}

async function searchWeb(query) {
  const url = "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query);
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; IndirimAvcisi/1.0)",
      "Accept": "text/html,application/xhtml+xml"
    }
  });

  if (!response.ok) {
    throw new Error(`DuckDuckGo HTTP ${response.status}`);
  }

  const html = await response.text();
  const results = [];
  // DDG may place href before or after class; inspect each anchor opening tag.
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];

  for (const anchor of anchors) {
    if (!/result__a|result-link/i.test(anchor.slice(0, anchor.indexOf(">") + 1))) continue;
    const openingTag = anchor.slice(0, anchor.indexOf(">") + 1);
    let link = getAttribute(openingTag, "href");
    const title = clean(anchor.replace(/^<a\b[^>]*>/i, "").replace(/<\/a>$/i, ""));
    if (!link || !title) continue;

    try {
      const parsed = new URL(link, "https://html.duckduckgo.com");
      if (parsed.hostname.includes("duckduckgo.com") && parsed.pathname.includes("/l/")) {
        link = parsed.searchParams.get("uddg") || link;
      } else {
        link = parsed.href;
      }
    } catch {}

    if (!/^https?:\/\//i.test(link)) continue;
    results.push({ url: link, title, snippet: "" });
    if (results.length >= 10) break;
  }
  return { results, htmlLength: html.length };
}

export async function onRequestGet({ request }) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").trim();
  const days = Math.min(30, Math.max(1, Number(params.get("days") || 7)));
  const sources = (params.get("sources") || "instagram,x,dh")
    .split(",").filter(key => SOURCES[key]);

  if (!q) return Response.json({ error: "Mağaza adı gerekli." }, { status: 400 });
  if (!sources.length) return Response.json({ error: "En az bir kaynak seç." }, { status: 400 });

  const keywords = ["indirim kupon kampanya fırsat kod"];
  const checks = await Promise.all(sources.map(async key => {
    const source = SOURCES[key];
    const query = `${source.site} "${q}" ${keywords[0]}`;
    try {
      const found = await searchWeb(query);
      return {
        key,
        label: source.label,
        count: found.results.length,
        htmlLength: found.htmlLength,
        results: found.results.map(item => ({ ...item, source: source.label }))
      };
    } catch (error) {
      return { key, label: source.label, count: 0, error: String(error), results: [] };
    }
  }));

  const seen = new Set();
  const results = [];
  for (const group of checks) {
    for (const item of group.results) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      const code = extractCode(item.title + " " + item.snippet);
      results.push({
        ...item,
        code,
        confidence: 0,
        dateLabel: "Tarih teyit edilmeli"
      });
    }
  }

  return Response.json({
    results,
    note: results.length
      ? `${results.length} sonuç bulundu. Yayın tarihi ve kupon geçerliliğini kaynağında kontrol et.`
      : "Arama servisi yanıt verdi ancak sonuç ayrıştırılamadı veya eşleşme bulamadı. Ayrıntılar için diagnostics alanına bak.",
    diagnostics: checks.map(({ key, label, count, htmlLength, error }) => ({
      source: label, count, htmlLength: htmlLength || 0, error: error || null
    })),
    dateRangeDays: days,
    disclaimer: "Bu ücretsiz arama tüm sosyal medya gönderilerini kapsamaz; tarih ve kupon geçerliliği kaynakta doğrulanmalıdır."
  });
}
