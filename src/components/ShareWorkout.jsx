import { APP_LINK, INVITE, startCard, roundRect, DISPLAY_FONT, BODY_FONT } from "../utils/cardCanvas";
import { FRONT_REGIONS, BACK_REGIONS } from "../utils/anatomyRegions";
import { MUSCLES, SHADE_STEPS, countDoneSets, getMuscleSets, tierForSets } from "../utils/muscleMap";
import { findNewRecords, formatNumber, getBests, getVolume, setsBefore } from "../utils/strength";
import frontImage from "../assets/anatomy/front.webp";
import backImage from "../assets/anatomy/back.webp";
import CardPreview from "./CardPreview";

const ORANGE = "#ff5c00", TEXT = "#f2f0ec", MUTED = "#b0b0b5", GOLD = "#ffc857";
const TIER_ALPHA = [0, 0.4, 0.7, 1]; // same strengths as MuscleMap.module.css
const FIGURE = { w: 800, h: 1400 };

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

let images = null; // both figures, loaded once
const loadFigures = () => {
  images ??= Promise.all([frontImage, backImage].map(loadImage)).catch((e) => { images = null; throw e; });
  return images;
};

function drawFigure(ctx, image, regions, tiers, x, y, height) {
  const scale = height / FIGURE.h;
  ctx.save();
  roundRect(ctx, x, y, FIGURE.w * scale, height, 20);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.drawImage(image, 0, 0, FIGURE.w, FIGURE.h);
  for (const { muscle, cloth, d } of regions) {
    if (!tiers[muscle]) continue;
    ctx.globalAlpha = TIER_ALPHA[tiers[muscle]];
    ctx.globalCompositeOperation = cloth ? "screen" : "multiply";
    ctx.fillStyle = cloth ? "#b84200" : "#ff6a14";
    ctx.fill(new Path2D(d));
  }
  ctx.restore();
}

// Shortens text with "…" until it fits.
function fit(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function wrapTitle(ctx, text, width) {
  const words = text.split(" ");
  let first = words.shift();
  while (words.length && ctx.measureText(`${first} ${words[0]}`).width <= width) first += ` ${words.shift()}`;
  if (/^[—–-]$/.test(words[0] ?? "")) words.shift(); // don't start a line with a dash
  return [first.replace(/\s[—–-]$/, ""), words.join(" ")].filter(Boolean).map((line) => fit(ctx, line, width));
}

const drawing = new WeakMap(); // canvas -> latest request, so a slow one can't paint over it

async function drawWorkout(canvas, format, { sessionName, dateLabel, unit, lines, sets, volume, tiers }) {
  const request = {};
  drawing.set(canvas, request);
  const figures = await loadFigures().catch(() => null); // the card still works without them
  if (drawing.get(canvas) !== request) return;

  const { ctx, W, H, isStory, topPad } = startCard(canvas, format, dateLabel);
  const left = 80;
  const right = W - 80;

  // Session name
  const titleSize = isStory ? 80 : 60;
  ctx.font = `800 ${titleSize}px ${DISPLAY_FONT}`;
  let y = topPad + 76 + titleSize + (isStory ? 40 : 14);
  wrapTitle(ctx, sessionName, right - left).forEach((line, i) => {
    ctx.fillStyle = i === 0 ? TEXT : ORANGE;
    ctx.fillText(line, left, y);
    y += titleSize * 1.12;
  });

  // Numbers
  const stats = [
    [sets, sets === 1 ? "set" : "sets"],
    [lines.length, lines.length === 1 ? "exercise" : "exercises"],
    ...(volume > 0 ? [[`${formatNumber(Math.round(volume))} ${unit}`, "lifted"]] : []),
  ];
  const statSize = isStory ? 60 : 46;
  y += isStory ? 40 : 10;
  let x = left;
  stats.forEach(([value, label]) => {
    ctx.font = `800 ${statSize}px ${DISPLAY_FONT}`;
    ctx.fillStyle = TEXT;
    ctx.fillText(String(value), x, y);
    const valueWidth = ctx.measureText(String(value)).width;
    ctx.font = `500 ${isStory ? 30 : 26}px ${BODY_FONT}`;
    ctx.fillStyle = MUTED;
    ctx.fillText(label, x, y + (isStory ? 44 : 36));
    x += Math.max(valueWidth, ctx.measureText(label).width) + (isStory ? 80 : 56);
  });
  y += isStory ? 100 : 80;

  // Body map: beside the list on a post, above it on a story.
  const bottom = H - (isStory ? 220 : 150);
  const gap = 20;
  const figureH = isStory ? 620 : Math.min(400, bottom - y);
  const figureW = figureH * (FIGURE.w / FIGURE.h);
  const mapWidth = figureW * 2 + gap;
  if (figures) {
    const mapX = isStory ? (W - mapWidth) / 2 : right - mapWidth;
    drawFigure(ctx, figures[0], FRONT_REGIONS, tiers, mapX, y, figureH);
    drawFigure(ctx, figures[1], BACK_REGIONS, tiers, mapX + figureW + gap, y, figureH);
  }
  const listRight = isStory || !figures ? right : right - mapWidth - 44;
  if (isStory && figures) y += figureH + 60;

  // Exercises, records first so they're never the ones left out
  const rowH = isStory ? 76 : 80;
  const room = Math.max(1, Math.floor((bottom - y) / rowH));
  const ordered = [...lines].sort((a, b) => b.record - a.record);
  const shown = new Set(ordered.slice(0, lines.length > room ? room - 1 : room));
  y += isStory ? 34 : 28;
  lines.filter((line) => shown.has(line)).forEach(({ name, best, record }) => {
    ctx.font = `600 ${isStory ? 34 : 29}px ${BODY_FONT}`;
    ctx.fillStyle = TEXT;
    if (isStory) {
      ctx.textAlign = "right";
      ctx.fillStyle = record ? GOLD : MUTED;
      const detail = record ? `${best} · New record` : best;
      ctx.fillText(detail, right, y);
      const detailWidth = ctx.measureText(detail).width;
      ctx.textAlign = "left";
      ctx.fillStyle = TEXT;
      ctx.fillText(fit(ctx, name, listRight - left - detailWidth - 30), left, y);
    } else {
      ctx.fillText(fit(ctx, name, listRight - left), left, y);
      ctx.font = `500 24px ${BODY_FONT}`;
      ctx.fillStyle = record ? GOLD : MUTED;
      ctx.fillText(fit(ctx, record ? `${best} · New record` : best, listRight - left), left, y + 33);
    }
    y += rowH;
  });
  if (shown.size < lines.length) {
    ctx.font = `600 ${isStory ? 30 : 26}px ${BODY_FONT}`;
    ctx.fillStyle = ORANGE;
    ctx.fillText(`+ ${lines.length - shown.size} more`, left, y);
  }
}

// Today's workout as an image to post. `exercises` may include sets not done; `logs`
// are used to spot records.
export default function ShareWorkout({ sessionName, dateLabel, exercises, logs, iso, unit }) {
  const lines = exercises
    .map((ex) => ({ name: ex.name, done: ex.sets.filter((s) => s.done) }))
    .filter(({ done }) => done.length > 0)
    .map(({ name, done }) => {
      const best = getBests(name, done);
      return {
        name,
        best: best?.weight > 0 ? `${formatNumber(best.weight)} ${unit} × ${best.weightReps}` : `${best?.reps ?? 0} reps`,
        record: findNewRecords(getBests(name, setsBefore(logs, name, iso)), best, unit).length > 0,
      };
    });
  if (lines.length === 0) return null;

  const counts = countDoneSets(exercises);
  const totals = getMuscleSets(counts);
  const sets = counts.reduce((n, ex) => n + ex.sets, 0);
  const volume = getVolume(exercises.map((ex) => ({ sets: ex.sets.filter((s) => s.done) })));
  const tiers = Object.fromEntries(MUSCLES.map((m) => [m, tierForSets(totals[m], SHADE_STEPS.day)]));
  const summary = [
    `${sets} ${sets === 1 ? "set" : "sets"}`,
    ...(volume > 0 ? [`${formatNumber(Math.round(volume))} ${unit} lifted`] : []),
  ].join(", ");

  return (
    <CardPreview
      label="Share your workout"
      draw={drawWorkout}
      data={{ sessionName, dateLabel, unit, lines, sets, volume, tiers }}
      fileName={`workout-${iso}`}
      shareLabel="Share my workout"
      title={sessionName}
      text={`${summary}. ${INVITE} https://${APP_LINK}`}
    />
  );
}
