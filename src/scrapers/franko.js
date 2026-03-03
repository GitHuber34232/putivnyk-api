const cheerio = require("cheerio");

const VENUE = {
  name: "Театр імені Івана Франка",
  lat: 50.4437,
  lon: 30.5191,
  category: "theater",
};

const MONTHS_UK = {
  "СІЧНЯ": "01", "ЛЮТОГО": "02", "БЕРЕЗНЯ": "03", "КВІТНЯ": "04",
  "ТРАВНЯ": "05", "ЧЕРВНЯ": "06", "ЛИПНЯ": "07", "СЕРПНЯ": "08",
  "ВЕРЕСНЯ": "09", "ЖОВТНЯ": "10", "ЛИСТОПАДА": "11", "ГРУДНЯ": "12",
  "січня": "01", "лютого": "02", "березня": "03", "квітня": "04",
  "травня": "05", "червня": "06", "липня": "07", "серпня": "08",
  "вересня": "09", "жовтня": "10", "листопада": "11", "грудня": "12",
};

const DAY_ABBR = {
  "ПН": true, "ВТ": true, "СР": true, "ЧТ": true, "ПТ": true, "СБ": true, "НД": true,
};

async function scrape() {
  try {
    const res = await fetch("https://ft.org.ua/", {
      headers: { "User-Agent": "PutivnykBot/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const $ = cheerio.load(html);
    const events = [];

    const links = [];
    $("a[href*='sales.ft.org.ua/events/']").each((_, el) => {
      const href = $(el).attr("href") || "";
      const text = $(el).text().trim();
      if (href && text && !links.find((l) => l.href === href)) {
        links.push({ href, text });
      }
    });

    const now = new Date();
    const year = now.getFullYear();

    for (const link of links) {
      try {
        const raw = link.text;
        const dateMatch = raw.match(/(\d{1,2})\s+(СІЧНЯ|ЛЮТОГО|БЕРЕЗНЯ|КВІТНЯ|ТРАВНЯ|ЧЕРВНЯ|ЛИПНЯ|СЕРПНЯ|ВЕРЕСНЯ|ЖОВТНЯ|ЛИСТОПАДА|ГРУДНЯ)/i);
        if (!dateMatch) continue;

        const dd = dateMatch[1].padStart(2, "0");
        const mm = MONTHS_UK[dateMatch[2]] || MONTHS_UK[dateMatch[2].toLowerCase()];
        if (!mm) continue;

        const titleParts = raw.split(dateMatch[0]);
        let title = (titleParts[0] || "").trim();
        title = title.replace(/^(ПН|ВТ|СР|ЧТ|ПТ|СБ|НД),?\s*/i, "").trim();
        if (!title) {
          const upper = raw.match(/^[А-ЯІЇЄҐ\s''\-–()]+/u);
          title = upper ? upper[0].trim() : raw.slice(0, 60);
        }

        const cleanTitle = title
          .replace(/\s+/g, " ")
          .replace(/^(.+?)\1$/i, "$1")
          .trim();

        if (!cleanTitle) continue;

        const timeMatch = raw.match(/(\d{2}:\d{2})/);
        const time = timeMatch ? timeMatch[1] : "18:00";
        const durationMatch = raw.match(/(\d+)\s*хвилин/);
        const durationMin = durationMatch ? parseInt(durationMatch[1]) : null;

        const startsAt = `${year}-${mm}-${dd}T${time}:00+02:00`;
        let endsAt = null;
        if (durationMin) {
          const start = new Date(startsAt);
          start.setMinutes(start.getMinutes() + durationMin);
          endsAt = start.toISOString().replace("Z", "+02:00");
        }

        events.push({
          id: `franko-${mm}${dd}-${events.length}`,
          title: cleanTitle,
          description: durationMin ? `Тривалість: ${durationMin} хв` : null,
          category: "theater",
          starts_at: startsAt,
          ends_at: endsAt,
          location_name: VENUE.name,
          latitude: VENUE.lat,
          longitude: VENUE.lon,
          ticket_url: link.href,
          price_from: null,
          price_to: null,
          cover_url: null,
          category_translations: { theater: "Театр" },
        });
      } catch {}
    }

    return events;
  } catch {
    return [];
  }
}

module.exports = { scrape, venue: VENUE };
