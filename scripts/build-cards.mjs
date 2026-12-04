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

// ---------- Düzen ----------
// GitHub README'de grid yok. Sol kutular <img align="left"> ile yüzer; GitHub bu
// resimlere 20px sağ boşluk verir. Dikey aralık da 20px olsun diye her kartın
// altında saydam GAP payı var (satır kutusunun kendi boşluğu LINE ile hesaba katılır).
const FULL = 840, HALF = 405, GAP = 14, LINE = 6;
const ROW = 196; // sağ sütundaki proje kartı
const TALL = 2 * ROW + GAP + 2 * LINE; // Tutma: iki proje kartı + aradaki boşluk
const PILL = 46;
const STACK_H = 4 * PILL + 3 * (GAP + LINE); // dört iletişim hapıyla aynı boy

const svgP = (w, h, body, title, pad = GAP) => svg(w, h + pad, body, title);

const footer = (w, h, left, right) => `
<line x1="26" y1="${h - 58}" x2="${w - 26}" y2="${h - 58}" stroke="${C.line}" stroke-width="1.5"/>
${text(26, h - 26, left, 14, 700, C.muted)}
${right ? text(w - 26, h - 26, right, 15, 800, C.ink, `text-anchor="end"`) : ""}`;

const pill = (xRight, y, label, dot) => {
  const pw = approxWidth(label, 12, 700) + (dot ? 34 : 24);
  const x = xRight - pw;
  return `<rect x="${x}" y="${y}" width="${pw}" height="26" rx="13" fill="${C.lime3}"/>
${dot ? `<circle cx="${x + 15}" cy="${y + 13}" r="5" fill="${dot}"/>` : ""}
${text(dot ? x + 25 : x + pw / 2, y + 17.5, label, 12, 700, C.body, dot ? "" : `text-anchor="middle"`)}`;
};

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

// ---------- Kapak ----------
{
  const w = FULL, h = 190;
  const body = `
<rect width="${w}" height="${h}" rx="26" fill="${C.lime}"/>
${text(40, 76, "Kayra Demirkan", 46, 900, C.ink, `letter-spacing="-1.4"`)}
${text(42, 108, "Founder of Exludio · İzmir, Turkey", 19, 700, C.body)}
${text(42, 142, "I build web platforms, native iOS and Android apps,", 16, 500, C.ink)}
${text(42, 164, "and the tools that run them, end to end.", 16, 500, C.ink)}
<circle cx="${w - 105}" cy="${h / 2}" r="66" fill="${C.ink}"/>
${text(w - 105, h / 2 + 19, "KD", 52, 900, C.lime, `text-anchor="middle" letter-spacing="-1.5"`)}`;
  write("hero.svg", svgP(w, h, body, "Kayra Demirkan, founder of Exludio", GAP * (FULL / 832)));
}

// ---------- Tutma (uzun kutu) ----------
{
  const w = HALF, h = TALL;
  const icon = readFileSync(join(ROOT, "scripts", "tutma-icon.png")).toString("base64");
  const fig = (x, y, n, label) =>
    `${text(x, y, n, 32, 900, C.red, `letter-spacing="-0.6"`)}
${text(x, y + 24, label, 12.5, 600, C.muted)}`;
  const body = `
${card(w, h)}
<defs><clipPath id="ic"><rect x="26" y="28" width="104" height="104" rx="24"/></clipPath></defs>
<image x="26" y="28" width="104" height="104" clip-path="url(#ic)" xlink:href="data:image/png;base64,${icon}"/>
<rect x="26.5" y="28.5" width="103" height="103" rx="23.5" fill="none" stroke="#000" stroke-opacity=".06"/>
${pill(w - 24, 30, "App")}
${text(26, 190, "Tutma: Tuvalet Bul!", 29, 900, C.ink, `letter-spacing="-0.8"`)}
${text(27, 219, "The nearest clean toilet in Turkey.", 15.5, 500, C.body)}
<line x1="26" y1="252" x2="${w - 26}" y2="252" stroke="${C.line}" stroke-width="1.5"/>
${fig(26, 304, "81", "provinces")}
${fig(126, 304, "889", "districts")}
${fig(236, 304, "24,700", "locations")}
${footer(w, h, "iOS · Android", "Built at Exludio")}`;
  write("tutma.svg", svgP(w, h, body, "Tutma: Tuvalet Bul! The nearest clean toilet in Turkey. 81 provinces, 889 districts, 24,700 locations. iOS and Android. Built at Exludio."));
}

// ---------- Proje kartları ----------
function project(name, { title: t, lang, color, desc, meta, stars }) {
  const w = HALF, h = ROW;
  const lines = wrap(desc, 42);
  const body = `
${card(w, h)}
${text(26, 54, t, 26, 900, C.ink, `letter-spacing="-0.6"`)}
${pill(w - 24, 32, lang, color)}
${lines.map((l, i) => text(26, 86 + i * 21, l, 15, 500, C.body)).join("\n")}
${footer(w, h, meta, `★ ${stars}`)}`;
  write(`project-${name}.svg`, svgP(w, h, body, `${t}: ${desc}`));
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

// ---------- Teknoloji ----------
{
  const w = HALF, h = STACK_H;
  const rows = [
    ["Web", "TypeScript, Next.js, React"],
    ["Mobile", "React Native, Swift, Flutter"],
    ["Backend", "Node.js, FastAPI, PostgreSQL"],
    ["Infra", "Docker, Linux, Nginx, Vercel"],
  ];
  const top = 92, gapY = (h - top - 30) / (rows.length - 1);
  const body = `
${card(w, h)}
${text(26, 56, "Stack", 26, 900, C.ink, `letter-spacing="-0.6"`)}
${rows
  .map(([l, items], i) => {
    const y = top + i * gapY;
    return `${text(26, y, l, 14, 800, C.ink)}
${text(108, y, items, 14.5, 500, C.body)}`;
  })
  .join("\n")}`;
  write("stack.svg", svgP(w, h, body, "Stack. " + rows.map(([l, i]) => `${l}: ${i}`).join(". ")));
}

// ---------- İletişim ----------
function contact(name, label, sub) {
  const w = HALF, h = PILL;
  const body = `
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${h / 2}" fill="${C.card}" stroke="${C.line}" stroke-width="1.5"/>
${text(24, h / 2 + 5, label, 14, 800, C.ink)}
${text(w - 24, h / 2 + 5, sub, 13.5, 500, C.muted, `text-anchor="end"`)}`;
  write(`contact-${name}.svg`, svgP(w, h, body, `${label}: ${sub}`));
}
contact("site", "Website", "exludio.com");
contact("linkedin", "LinkedIn", "in/kayrademirkan");
contact("x", "X", "@kayrademirkann");
contact("email", "Email", "kayrademirkan@gmail.com");

// ---------- Etkinlik grafiği ----------
{
  const w = FULL, h = 214;
  const x0 = 250, x1 = w - 28, base = h - 46, top = 48;
  const n = weeks.length;
  const step = (x1 - x0) / n;
  const bw = Math.max(3, step - 3.5);
  const max = Math.max(...weeks.map((wk) => wk.total), 1);
  const peak = weeks.findIndex((wk) => wk.total === max);
  const bars = weeks
    .map((wk, i) => {
      const bh = wk.total ? Math.max(3, ((base - top) * wk.total) / max) : 0;
      const x = x0 + i * step + (step - bw) / 2;
      return bh
        ? `<rect x="${x.toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="${i === peak ? C.ink : C.lime}"/>`
        : "";
    })
    .join("\n");
  const months = [];
  weeks.forEach((wk, i) => {
    if (!i || i >= n - 2) return;
    const d = new Date(wk.start + "T00:00:00Z");
    const prev = new Date(weeks[i - 1].start + "T00:00:00Z");
    if (d.getUTCMonth() !== prev.getUTCMonth())
      months.push(text((x0 + i * step).toFixed(1), base + 24, d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), 11.5, 600, C.muted));
  });
  const peakX = x0 + peak * step + step / 2;
  const body = `
${card(w, h)}
${text(26, 70, fmt(cal.totalContributions), 44, 900, C.ink, `letter-spacing="-1.4"`)}
${text(28, 94, "contributions in the last year", 13.5, 600, C.muted)}
<line x1="26" y1="118" x2="214" y2="118" stroke="${C.line}" stroke-width="1.5"/>
${text(26, 156, String(activeDays), 22, 900, C.ink)}
${text(26, 176, "active days", 12.5, 600, C.muted)}
${text(122, 156, `${longest} days`, 22, 900, C.ink)}
${text(122, 176, "longest streak", 12.5, 600, C.muted)}
<line x1="${x0}" y1="${base + 0.5}" x2="${x1}" y2="${base + 0.5}" stroke="${C.line}" stroke-width="1.5"/>
${bars}
${months.join("\n")}
${text(peakX, top - 10, fmt(max), 12, 800, C.ink, `text-anchor="${peak > n - 4 ? "end" : "middle"}"`)}`;
  write("activity.svg", svg(w, h, body, `${fmt(cal.totalContributions)} contributions in the last year`));
}

// ---------- Önbellek kırıcı ----------
// GitHub resimleri dakikalarca önbellekte tutar ve yönlendirmede ?v= sorgusunu atar.
// Bu yüzden içeriğin kısa özetini dosya adına koyarız: kart değişince adres de değişir.
{
  const { createHash } = await import("node:crypto");
  const { readdirSync, renameSync, unlinkSync } = await import("node:fs");
  const files = readdirSync(OUT);
  const fresh = files.filter((f) => /^[\w-]+\.svg$/.test(f));
  const map = {};
  for (const f of fresh) {
    const base = f.replace(/\.svg$/, "");
    const v = createHash("sha1").update(readFileSync(join(OUT, f))).digest("hex").slice(0, 8);
    for (const old of files) if (old.startsWith(base + ".") && old !== f) unlinkSync(join(OUT, old));
    renameSync(join(OUT, f), join(OUT, `${base}.${v}.svg`));
    map[base] = `${base}.${v}.svg`;
  }
  const readmePath = join(ROOT, "README.md");
  const readme = readFileSync(readmePath, "utf8").replace(
    /src="assets\/([\w-]+)(?:\.[0-9a-f]{8})?\.svg(?:\?v=\w+)?"/g,
    (m, base) => (map[base] ? `src="assets/${map[base]}"` : m),
  );
  writeFileSync(readmePath, readme);
  console.log("README image names updated");
}
