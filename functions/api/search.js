
const SOURCES = {
  instagram: { label: "Instagram", site: "site:instagram.com" },
  x: { label: "X", site: "(site:x.com OR site:twitter.com)" },
  dh: { label: "DonanımHaber", site: "site:forum.donanimhaber.com" }
};

function clean(s) {
  return (s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function extractCode(text) {
  const m = text.match(
    /(?:kupon|indirim|promo|promosyon)\s*(?:kodu)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9_-]{4,19})/i
  );
  return m ? m[1].toUpperCase() : null;
}

async function searchWeb(query) {
  const url = "https://html.duckduckgo.com/html/?q=" +
    encodeURIComponent(query);

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0"
    }
  });

  if (!response.ok) throw new Error("Arama servisi yanıt vermedi.");

  const html = await response.text();
  const results = [];
  const regex = /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/gi;

  let m;
  while ((m = regex.exec(html)) !== null && results.length < 10) {
    let link = m[1];

    try {
      if (link.startsWith("//duckduckgo.com/l/")) {
        link = new URL(
          "https:" + link
        ).searchParams.get("uddg") || link;
      }
    } catch {}

    results.push({
      url: link,
      title: clean(m[2]),
      snippet: clean(m[3] || "")
    });
  }

  return results;
}

export async function onRequestGet({ request }) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").trim();
  const days = Math.min(30, Math.max(1, Number(params.get("days") || 7)));
  const sources = (params.get("sources") || "instagram,x,dh")
    .split(",")
    .filter(s => SOURCES[s]);

  if (!q) {
    return Response.json({ error: "Mağaza adı gerekli." }, { status: 400 });
  }

  const after = new Date(Date.now() - days * 86400000)
    .toISOString().slice(0, 10);

  const groups = await Promise.all(
    sources.map(async key => {
      const source = SOURCES[key];
      const query = `"${q}" (indirim OR kupon OR kampanya OR fırsat OR kod) ${source.site} after:${after}`;

      try {
        return (await searchWeb(query)).map(item => ({
          ...item,
          source: source.label
        }));
      } catch {
        return [];
      }
    })
  );

  const seen = new Set();
  const results = [];

  for (const item of groups.flat()) {
    if (!item.url || seen.has(item.url)) continue;
    seen.add(item.url);

    const code = extractCode(item.title + " " + item.snippet);

    results.push({
      ...item,
      code,
      confidence: 0,
      dateLabel: "Tarih teyit edilmeli"
    });
  }

  return Response.json({
    results,
    note: results.length
      ? `${results.length} sonuç bulundu. Kodları mağazada kontrol et.`
      : "Sonuç bulunamadı. Farklı arama kelimeleri deneyebilirsin."
  });
}
