/**
 * Generates every brand asset from one vector definition.
 *
 *   node scripts/generate-icons.mjs
 *
 * Outputs:
 *   src/app/icon.svg              scalable favicon
 *   src/app/favicon.ico           legacy favicon (16/32/48)
 *   src/app/apple-icon.png        iOS home screen (180, full bleed)
 *   public/opengraph-image.png    social card (1200x630), referenced by lib/seo.ts
 *   public/icon-192.png           PWA icon, purpose "any"
 *   public/icon-512.png           PWA icon, purpose "any"
 *   public/icon-maskable-512.png  PWA icon, purpose "maskable"
 *   public/screenshot-wide.png    manifest screenshot (1280x720)
 *   public/screenshot-narrow.png  manifest screenshot (375x812)
 *
 * Requires sharp (a dev dependency) and ImageMagick (`magick`) for the .ico.
 * Text is rendered with system fonts: Inter where installed, otherwise SF Pro
 * or Helvetica Neue (macOS), so the text-bearing images differ between
 * machines. Regenerate them on macOS to keep the published look.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

/** Outputs are written relative to the repo, wherever the script is run from. */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = (file) => join(ROOT, file);

/* ------------------------------------------------------------------ palette */

// Mirrors the UI: the logo gradient, the dark canvas and the accent blues.
const BRAND = ["#1f47d6", "#2b5cf6", "#38bdf8"];
const SUN = "#ffd76a";
const INK = { canvas: "#0a0c10", ink: "#eef1f6", ink2: "#adb6c6", ink3: "#8690a2", accent: "#86a4ff" };
// Stops of the temperature scale (cool → warm), as in src/lib/palette.ts.
const TEMP = ["#34aaf5", "#22c4c4", "#56cc78", "#d6c838", "#ffa030", "#f6603c"];

/* ------------------------------------------------------------------- artwork */

function defs(size) {
  return `
    <linearGradient id="brand" gradientUnits="userSpaceOnUse"
        x1="0" y1="${size}" x2="${size}" y2="0">
      <stop offset="0" stop-color="${BRAND[0]}"/>
      <stop offset="0.55" stop-color="${BRAND[1]}"/>
      <stop offset="1" stop-color="${BRAND[2]}"/>
    </linearGradient>`;
}

/**
 * The mark on a 512 grid: the in-app LogoMark (src/components/Logo.tsx) at
 * 16×. A sun rising over two horizon lines.
 *
 * `simplify` drops the lower line and thickens the horizon, which keeps the
 * glyph readable at 16px where 1px lines collapse into noise.
 */
function mark({ simplify = false } = {}) {
  const sun = `<path d="M153.6 252.8a102.4 102.4 0 0 1 204.8 0z" fill="${SUN}"/>`;
  if (simplify) {
    return `${sun}
  <rect x="96" y="278.4" width="320" height="56" rx="28" fill="#fff"/>`;
  }
  return `${sun}
  <rect x="96" y="278.4" width="320" height="35.2" rx="17.6" fill="#fff"/>
  <rect x="160" y="342.4" width="192" height="35.2" rx="17.6" fill="#fff" opacity="0.6"/>`;
}

/** Bounding box of the full mark, used to recentre the inset variants. */
const MARK_BOX = { x: 96, y: 150.4, w: 320, h: 227.2 };

/**
 * @param {object} options
 * @param {number} [options.radius] corner radius, 0 for full bleed
 * @param {number} [options.inset] 0-1 share of the canvas the mark may occupy
 * @param {boolean} [options.simplify] use the reduced-detail glyph
 */
function iconSvg({ radius = 144, inset = 1, simplify = false } = {}) {
  const size = 512;
  let art = mark({ simplify });

  if (inset < 1) {
    // Fit the mark inside a centred circle of `inset` diameter, which is what
    // Android's maskable safe zone and iOS's squircle both effectively demand.
    const cx = MARK_BOX.x + MARK_BOX.w / 2;
    const cy = MARK_BOX.y + MARK_BOX.h / 2;
    const half = Math.hypot(MARK_BOX.w, MARK_BOX.h) / 2;
    const scale = Math.min(1, (size * inset) / 2 / half);
    const tx = size / 2 - cx * scale;
    const ty = size / 2 - cy * scale;
    art = `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${art}</g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <title>WeatherNow</title>
  <defs>${defs(size)}
    <clipPath id="frame"><rect width="${size}" height="${size}" rx="${radius}"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${size}" height="${size}" fill="url(#brand)"/>
    ${art}
  </g>
</svg>`;
}

/* ------------------------------------------------- shared card decoration */

// Inter where installed, then the closest system grotesques.
const FONT = "Inter, SF Pro Display, Helvetica Neue, Helvetica, Arial, sans-serif";

/** Catmull-Rom → cubic bezier, same easing the in-app charts use. */
function smoothPath(pts) {
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    const c = (v) => v.toFixed(1);
    d += ` C ${c(p1[0] + (p2[0] - p0[0]) * t)} ${c(p1[1] + (p2[1] - p0[1]) * t)}, ${c(p2[0] - (p3[0] - p1[0]) * t)} ${c(
      p2[1] - (p3[1] - p1[1]) * t
    )}, ${c(p2[0])} ${c(p2[1])}`;
  }
  return d;
}

/** Background shared by the social card and the screenshots: dark canvas, brand light, dot grid. */
function backdrop(w, h, id) {
  const r = Math.max(w, h);
  return {
    defs: `
    <radialGradient id="${id}-glow" gradientUnits="userSpaceOnUse" cx="${w * 0.82}" cy="${-h * 0.1}" r="${r * 0.75}">
      <stop offset="0" stop-color="${BRAND[1]}" stop-opacity="0.55"/>
      <stop offset="0.45" stop-color="${BRAND[1]}" stop-opacity="0.12"/>
      <stop offset="1" stop-color="${BRAND[1]}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-glow2" gradientUnits="userSpaceOnUse" cx="${w * 0.05}" cy="${h * 1.05}" r="${r * 0.5}">
      <stop offset="0" stop-color="${BRAND[2]}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${BRAND[2]}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="${id}-dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1.2" fill="#ffffff" fill-opacity="0.07"/>
    </pattern>`,
    body: `
  <rect width="${w}" height="${h}" fill="${INK.canvas}"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-dots)"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-glow)"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-glow2)"/>`,
  };
}

/**
 * A temperature curve stroked with the temperature scale. Just a line: an area
 * under it shows hard vertical edges at both ends on the dark canvas.
 */
function tempCurve(width, height, id) {
  const ys = [0.78, 0.6, 0.66, 0.38, 0.46, 0.16, 0.3, 0.08];
  const pts = ys.map((y, i) => [(i / (ys.length - 1)) * width, y * height]);
  const line = smoothPath(pts);
  const stops = TEMP.map((c, i) => `<stop offset="${(i / (TEMP.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("");
  return {
    defs: `
    <linearGradient id="${id}-line" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${width}" y2="0">${stops}</linearGradient>`,
    body: `
    <path d="${line}" fill="none" stroke="url(#${id}-line)" stroke-width="${Math.max(4, height * 0.05).toFixed(1)}"
      stroke-linecap="round" stroke-linejoin="round"/>`,
  };
}

/** The app mark at an arbitrary size, reusing the icon artwork. */
function markAt(x, y, size) {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 512).toFixed(4)})">
    <rect width="512" height="512" rx="144" fill="url(#brand)"/>
    ${mark()}
  </g>`;
}

/* ------------------------------------------------------- social card (OG) */

const W = 1200;
const H = 630;

function ogSvg() {
  const bg = backdrop(W, H, "og");
  const curve = tempCurve(1016, 150, "og");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>${bg.defs}${curve.defs}${defs(512)}</defs>
  ${bg.body}

  ${markAt(92, 96, 96)}
  <text x="92" y="318" font-family="${FONT}" font-size="104" font-weight="600"
    letter-spacing="-4" fill="${INK.ink}">Weather<tspan fill="${INK.accent}">Now</tspan></text>
  <text x="96" y="380" font-family="${FONT}" font-size="34" font-weight="400"
    fill="${INK.ink2}">Live conditions, hourly trends and a 14-day outlook</text>

  <g transform="translate(92 432)">${curve.body}</g>

  <text x="92" y="${H - 34}" font-family="${FONT}" font-size="24" font-weight="500"
    fill="${INK.ink3}">weather-now.app</text>
</svg>`;
}

/* ------------------------------------------------- PWA manifest screenshots */

/**
 * Branded cards for the manifest's `screenshots`, in the same role as before.
 * These are not captures of the running app — real screenshots would serve
 * the install prompt better.
 */
function brandCardSvg(w, h) {
  const unit = Math.min(w, h);
  const narrow = w < 500;
  const iconSize = unit * 0.2;
  const cx = w / 2;
  const top = h * (h > w ? 0.28 : 0.2);
  const titleSize = unit * (narrow ? 0.15 : 0.13);
  const subSize = unit * (narrow ? 0.042 : 0.042);
  const tagline = narrow ? "Live conditions · 14 days" : "Live conditions · hourly trends · 14-day outlook";
  const curveW = Math.min(w * 0.8, unit * 1.6);
  const curveH = unit * 0.2;
  const bg = backdrop(w, h, "sc");
  const curve = tempCurve(curveW, curveH, "sc");
  const titleY = top + iconSize + titleSize * 1.15;
  const subY = titleY + subSize * 2.1;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>${bg.defs}${curve.defs}${defs(512)}</defs>
  ${bg.body}
  ${markAt(cx - iconSize / 2, top, iconSize)}
  <text x="${cx}" y="${titleY.toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${titleSize.toFixed(1)}"
    font-weight="600" letter-spacing="${(-titleSize * 0.035).toFixed(2)}" fill="${INK.ink}">Weather<tspan fill="${INK.accent}">Now</tspan></text>
  <text x="${cx}" y="${subY.toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${subSize.toFixed(1)}"
    font-weight="400" fill="${INK.ink2}">${tagline}</text>
  <g transform="translate(${(cx - curveW / 2).toFixed(1)} ${(subY + unit * 0.12).toFixed(1)})">${curve.body}</g>
</svg>`;
}

/* ------------------------------------------------------------------ pipeline */

const svgToPng = (svg, size) =>
  sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** Fails before anything is overwritten when ImageMagick is missing, so the icons never end up half-regenerated. */
function assertMagick() {
  try {
    execFileSync("magick", ["-version"], { stdio: "ignore" });
  } catch {
    throw new Error("ImageMagick (`magick`) is required for favicon.ico; install it and run again. Nothing was written.");
  }
}

async function main() {
  assertMagick();
  const tmp = mkdtempSync(join(tmpdir(), "weathernow-icons-"));
  try {
    await generate(tmp);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

async function generate(tmp) {
  const rounded = iconSvg({ radius: 144 });
  const maskable = iconSvg({ radius: 0, inset: 0.78 });
  const apple = iconSvg({ radius: 0, inset: 0.92 });

  // Scalable favicon, checked into the app directory.
  writeFileSync(out("src/app/icon.svg"), rounded + "\n");

  const png = async (svg, size, file) => {
    await sharp(Buffer.from(svg))
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(out(file));
    console.log(`  ${file} (${size}x${size})`);
  };

  console.log("icons:");
  await png(rounded, 192, "public/icon-192.png");
  await png(rounded, 512, "public/icon-512.png");
  await png(maskable, 512, "public/icon-maskable-512.png");
  await png(apple, 180, "src/app/apple-icon.png");

  // Multi-resolution .ico. The 16px frame uses the reduced-detail glyph, where
  // the sun's rays would otherwise smear into a single blur.
  const simple = iconSvg({ radius: 144, simplify: true });
  const icoSizes = [16, 32, 48];
  const icoParts = [];
  for (const size of icoSizes) {
    const file = join(tmp, `ico-${size}.png`);
    writeFileSync(file, await svgToPng(size <= 16 ? simple : rounded, size));
    icoParts.push(file);
  }
  execFileSync("magick", [...icoParts, out("src/app/favicon.ico")]);
  console.log(`  src/app/favicon.ico (${icoSizes.join(", ")})`);

  console.log("social card:");
  await sharp(Buffer.from(ogSvg()), { density: 96 })
    .resize(W, H)
    .png({ compressionLevel: 9 })
    .toFile(out("public/opengraph-image.png"));
  console.log(`  public/opengraph-image.png (${W}x${H})`);

  console.log("manifest screenshots:");
  for (const [w, h, file] of [
    [1280, 720, "public/screenshot-wide.png"],
    [375, 812, "public/screenshot-narrow.png"],
  ]) {
    await sharp(Buffer.from(brandCardSvg(w, h)), { density: 96 })
      .resize(w, h)
      .png({ compressionLevel: 9 })
      .toFile(out(file));
    console.log(`  ${file} (${w}x${h})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
