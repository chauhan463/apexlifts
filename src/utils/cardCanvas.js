// Shared drawing for the share cards: background, heading, footer.

export const APP_LINK = "apexlifts.vercel.app";
export const INVITE = "Want to know yours?";

export const DISPLAY_FONT = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
export const BODY_FONT = "'Inter', system-ui, sans-serif";

export const roundRect = (ctx, x, y, w, h, r) => {
  const radii = Array.isArray(r) ? r : [r, r, r, r];
  ctx.beginPath();
  ctx.moveTo(x + radii[0], y);
  ctx.lineTo(x + w - radii[1], y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radii[1]);
  ctx.lineTo(x + w, y + h - radii[2]);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radii[2], y + h);
  ctx.lineTo(x + radii[3], y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radii[3]);
  ctx.lineTo(x, y + radii[0]);
  ctx.quadraticCurveTo(x, y, x + radii[0], y);
  ctx.closePath();
};

// Sizes the canvas and draws everything that's the same on every card.
// Returns { ctx, W, H, isStory, topPad }.
export const startCard = (canvas, format, heading = "") => {
  const isStory = format === "story";
  const W = 1080;
  const H = isStory ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#0d0d0f";
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient glow
  const glow = ctx.createRadialGradient(W * 0.5, isStory ? 360 : 200, 40, W * 0.5, isStory ? 360 : 200, 560);
  glow.addColorStop(0, "rgba(255,92,0,0.16)");
  glow.addColorStop(1, "rgba(255,92,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Grid texture
  ctx.strokeStyle = "rgba(255,92,0,0.045)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Orange accent bar top
  ctx.fillStyle = "#ff5c00";
  ctx.fillRect(0, 0, W, 8);

  const topPad = (isStory ? 180 : 105) - (heading ? 50 : 80);
  if (heading) {
    ctx.font = `600 28px ${BODY_FONT}`;
    ctx.fillStyle = "#b0b0b5";
    ctx.fillText(heading, 80, topPad + 42);

    ctx.strokeStyle = "#252528";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(80, topPad + 76); ctx.lineTo(W - 80, topPad + 76); ctx.stroke();
  }

  // Footer: an invitation and where to go. The address has to be readable, as images can't be tapped.
  const footerY = H - (isStory ? 130 : 62);
  ctx.textAlign = "center";
  ctx.font = `800 36px ${DISPLAY_FONT}`;
  ctx.fillStyle = "#f2f0ec";
  ctx.fillText(INVITE, W / 2, footerY - 46);
  ctx.font = `600 30px ${BODY_FONT}`;
  ctx.fillStyle = "#ff7a2e";
  ctx.fillText(APP_LINK, W / 2, footerY);
  ctx.textAlign = "left";

  return { ctx, W, H, isStory, topPad };
};

// Canvas text silently uses a fallback font until the real one has been loaded.
export const loadCardFonts = () =>
  Promise.all([`800 50px ${DISPLAY_FONT}`, `600 24px ${BODY_FONT}`].map((font) => document.fonts.load(font))).catch(() => {});
