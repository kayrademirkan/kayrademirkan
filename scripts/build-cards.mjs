// Profil README kartlarını (SVG) üretir.
// Çalıştırma: GITHUB_TOKEN=... node scripts/build-cards.mjs
// Grafik ve yıldız verisi GitHub API'den gelir; geri kalan kartlar sabit.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets");
mkdirSync(OUT, { recursive: true });

const USER = "kayrademirkan";
const TOKEN = process.env.GITHUB_TOKEN;

const C = {
  ground: "#FCFDED",
  lime: "#DEEE4D",
  lime2: "#E8F382",
  lime3: "#F2F8BB",
  ink: "#111111",
  body: "#34362A",
  muted: "#6E7156",
  card: "#FFFFFF",
  line: "#E3E9B4",
  red: "#E8402A",
};
const FONT = `Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (n) => n.toLocaleString("en-US");

function svg(w, h, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>text{font-family:${FONT}}</style>
${body}
</svg>
`;
}
const card = (w, h, fill = C.card) =>
  `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="20" fill="${fill}" stroke="${C.line}" stroke-width="1.5"/>`;
const text = (x, y, s, size, weight, fill, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${esc(s)}</text>`;

// Kaba metin genişliği tahmini (Inter): düzeni değil yalnızca hap genişliğini belirler.
const approxWidth = (s, size, weight = 700) => s.length * size * (weight >= 900 ? 0.66 : weight >= 800 ? 0.62 : 0.58);

function write(name, content) {
  writeFileSync(join(OUT, name), content);
  console.log("wrote", name);
}

async function gh(query, variables = {}) {
  if (!TOKEN) throw new Error("GITHUB_TOKEN gerekli");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-cards" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

// ---------- Veri ----------
const data = await gh(
  `query($login:String!){user(login:$login){
    contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
    guidelint: repository(name:"guidelint"){stargazerCount}
    opencrypto: repository(name:"opencrypto"){stargazerCount}
  }}`,
  { login: USER },
);
const cal = data.user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) => w.contributionDays);
const weeks = cal.weeks.map((w) => ({
  start: w.contributionDays[0].date,
  total: w.contributionDays.reduce((a, d) => a + d.contributionCount, 0),
}));
const activeDays = days.filter((d) => d.contributionCount > 0).length;
let longest = 0, run = 0;
for (const d of days) {
  run = d.contributionCount > 0 ? run + 1 : 0;
  longest = Math.max(longest, run);
}

// ---------- Hero ----------
{
  const w = 840, h = 280;
  const body = `
<rect width="${w}" height="${h}" rx="28" fill="${C.lime}"/>
${text(44, 104, "Kayra Demirkan", 54, 900, C.ink, `letter-spacing="-1.6"`)}
${text(46, 144, "Founder of Exludio · İzmir, Turkey", 21, 700, C.body)}
${text(46, 196, "I build web platforms, native iOS and Android apps,", 18, 500, C.ink)}
${text(46, 222, "and the tools that run them, end to end.", 18, 500, C.ink)}
<circle cx="704" cy="140" r="84" fill="${C.ink}"/>
${text(704, 166, "KD", 66, 900, C.lime, `text-anchor="middle" letter-spacing="-2"`)}`;
  write("hero.svg", svg(w, h, body, "Kayra Demirkan, founder of Exludio"));
}

// ---------- Bölüm başlıkları ----------
function title(name, label) {
  const w = 840, h = 64, size = 22;
  const tw = approxWidth(label.toUpperCase(), size, 900);
  const body = `
<rect x="0" y="14" width="${tw + 36}" height="42" rx="21" fill="${C.lime}"/>
${text(18, 43, label.toUpperCase(), size, 900, C.ink, `textLength="${tw}" lengthAdjust="spacing"`)}`;
  write(`title-${name}.svg`, svg(w, h, body, label));
}
title("apps", "Apps");
title("projects", "Open source");
title("activity", "Activity");
title("stack", "Stack");
title("contact", "Contact");

// ---------- Tutma ----------
{
  const w = 840, h = 168;
  const icon = readFileSync(join(ROOT, "scripts", "tutma-icon.png")).toString("base64");
  const tag = "Built at Exludio";
  const tagW = approxWidth(tag, 12, 700) + 24;
  const body = `
${card(w, h)}
<defs><clipPath id="ic"><rect x="28" y="30" width="108" height="108" rx="26"/></clipPath></defs>
<rect x="28" y="30" width="108" height="108" rx="26" fill="#000" opacity=".08" transform="translate(0 4)"/>
<image x="28" y="30" width="108" height="108" clip-path="url(#ic)" xlink:href="data:image/png;base64,${icon}"/>
${text(160, 72, "Tutma: Tuvalet Bul!", 30, 900, C.ink, `letter-spacing="-0.8"`)}
${text(161, 102, "The nearest clean toilet, anywhere in Turkey.", 17, 500, "#5E5A55")}
${text(161, 134, "81 provinces · 889 districts · 24,700 locations", 16, 800, C.red)}
<rect x="${w - 28 - tagW}" y="28" width="${tagW}" height="26" rx="13" fill="${C.lime3}"/>
${text(w - 28 - tagW / 2, 46, tag, 12, 700, C.body, `text-anchor="middle"`)}`;
  write("tutma.svg", svg(w, h, body, "Tutma: Tuvalet Bul! The nearest clean toilet, anywhere in Turkey."));
}

// ---------- Mağaza düğmeleri ----------
function store(name, small, big) {
  const w = 414, h = 64;
  const body = `
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${C.card}" stroke="${C.line}" stroke-width="1.5"/>
${text(w / 2, 27, small, 12, 500, C.muted, `text-anchor="middle"`)}
${text(w / 2, 48, big, 19, 800, C.ink, `text-anchor="middle"`)}`;
  write(`store-${name}.svg`, svg(w, h, body, `${small} ${big}`));
}
store("ios", "Download on the", "App Store");
store("android", "Get it on", "Google Play");

// ---------- Proje kartları ----------
function wrap(s, max) {
  const lines = [];
  let cur = "";
  for (const word of s.split(" ")) {
    if ((cur + " " + word).trim().length > max) {
      lines.push(cur);
      cur = word;
    } else cur = (cur + " " + word).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}
function project(name, { title: t, lang, color, desc, meta, stars }) {
  const w = 414, h = 214;
  const lines = wrap(desc, 42);
  const langW = approxWidth(lang, 12, 700) + 34;
  const body = `
${card(w, h)}
${text(26, 54, t, 26, 900, C.ink, `letter-spacing="-0.6"`)}
<rect x="${w - 24 - langW}" y="32" width="${langW}" height="26" rx="13" fill="${C.lime3}"/>
<circle cx="${w - 24 - langW + 15}" cy="45" r="5" fill="${color}"/>
${text(w - 24 - langW + 25, 49.5, lang, 12, 700, C.body)}
${lines.map((l, i) => text(26, 94 + i * 23, l, 15.5, 500, C.body)).join("\n")}
<line x1="26" y1="${h - 58}" x2="${w - 26}" y2="${h - 58}" stroke="${C.line}" stroke-width="1.5"/>
${text(26, h - 26, meta, 14, 700, C.muted)}
${text(w - 26, h - 26, `★ ${stars}`, 15, 800, C.ink, `text-anchor="end"`)}`;
  write(`project-${name}.svg`, svg(w, h, body, `${t}: ${desc}`));
}
project("guidelint", {
  title: "guidelint",
  lang: "TypeScript",
  color: "#3178C6",
  desc: "Pre-submission linter for App Store and Google Play. Flags likely rejection reasons before review.",
  meta: "51 rules · 4 languages · npm",
  stars: data.user.guidelint.stargazerCount,
});
project("opencrypto", {
  title: "opencrypto",
  lang: "Python",
  color: "#3572A5",
  desc: "Modular algorithmic trading framework for crypto: strategies, backtesting, live trading.",
  meta: "Backtesting · risk controls",
  stars: data.user.opencrypto.stargazerCount,
});

// ---------- Etkinlik grafiği ----------
{
  const w = 840, h = 330;
  const x0 = 28, x1 = w - 28, base = h - 52, top = 128;
  const n = weeks.length;
  const step = (x1 - x0) / n;
  const bw = Math.max(4, step - 4);
  const max = Math.max(...weeks.map((wk) => wk.total), 1);
  const peak = weeks.findIndex((wk) => wk.total === max);
  const bars = weeks
    .map((wk, i) => {
      const bh = wk.total ? Math.max(3, ((base - top) * wk.total) / max) : 0;
      const x = x0 + i * step + (step - bw) / 2;
      return bh ? `<rect x="${x.toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${i === peak ? C.ink : C.lime}"/>` : "";
    })
    .join("\n");
  // Ay etiketleri: her ayın ilk haftası
  const months = [];
  weeks.forEach((wk, i) => {
    const d = new Date(wk.start + "T00:00:00Z");
    const prev = i ? new Date(weeks[i - 1].start + "T00:00:00Z") : null;
    if (i > 0 && d.getUTCMonth() !== prev.getUTCMonth() && i < n - 2)
      months.push(text((x0 + i * step).toFixed(1), base + 26, d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), 12, 600, C.muted));
  });
  const stat = (x, value, label) =>
    `${text(x, 62, value, 26, 900, C.ink, `text-anchor="end" letter-spacing="-0.5"`)}
${text(x, 86, label, 13, 600, C.muted, `text-anchor="end"`)}`;
  const body = `
${card(w, h)}
${text(28, 70, fmt(cal.totalContributions), 50, 900, C.ink, `letter-spacing="-1.5"`)}
${text(30, 96, "contributions in the last year", 15, 600, C.muted)}
${stat(w - 200, String(activeDays), "active days")}
${stat(w - 28, `${longest} days`, "longest streak")}
<line x1="${x0}" y1="${base + 0.5}" x2="${x1}" y2="${base + 0.5}" stroke="${C.line}" stroke-width="1.5"/>
${bars}
${months.join("\n")}
${text(x0 + peak * step + step / 2, base - ((base - top) * max) / max - 10, fmt(max), 12, 800, C.ink, `text-anchor="${peak > n - 4 ? "end" : "middle"}"`)}`;
  write("activity.svg", svg(w, h, body, `${fmt(cal.totalContributions)} contributions in the last year`));
}

// ---------- Teknoloji ----------
{
  const w = 840;
  const rows = [
    ["Web", ["TypeScript", "Next.js", "React", "Tailwind CSS"]],
    ["Mobile", ["React Native", "Expo", "Swift", "SwiftUI", "Flutter"]],
    ["Backend", ["Node.js", "Python", "FastAPI", "PostgreSQL", "Prisma"]],
    ["Infra", ["Docker", "Linux", "Nginx", "Vercel"]],
  ];
  const rowH = 52, pad = 26;
  const h = pad * 2 + rows.length * rowH - 12;
  const out = [card(w, h)];
  rows.forEach(([label, items], r) => {
    const y = pad + r * rowH;
    out.push(text(28, y + 25, label, 15, 800, C.ink));
    let x = 150;
    for (const it of items) {
      const cw = approxWidth(it, 14, 700) + 30;
      out.push(`<rect x="${x}" y="${y}" width="${cw}" height="38" rx="19" fill="${C.lime3}"/>`);
      out.push(text(x + cw / 2, y + 24, it, 14, 700, C.ink, `text-anchor="middle"`));
      x += cw + 8;
    }
  });
  write("stack.svg", svg(w, h, out.join("\n"), "Stack: " + rows.map(([l, i]) => `${l}: ${i.join(", ")}`).join("; ")));
}

// ---------- İletişim ----------
function contact(name, label, dark) {
  const w = 204, h = 60;
  const body = `
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="30" fill="${dark ? C.card : C.lime}"${dark ? ` stroke="${C.line}" stroke-width="1.5"` : ""}/>
${text(w / 2, 36, label, 16, 800, C.ink, `text-anchor="middle"`)}`;
  write(`contact-${name}.svg`, svg(w, h, body, label));
}
contact("site", "exludio.com", false);
contact("linkedin", "LinkedIn", true);
contact("x", "X", true);
contact("email", "Email", true);
