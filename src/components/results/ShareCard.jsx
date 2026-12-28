import { useRef, useState, useEffect } from "react";
import styles from "./ShareCard.module.css";

const roundRect = (ctx, x, y, w, h, r) => {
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

const drawCard = (canvas, form, results, format) => {
  const isStory = format === "story";
  const W = 1080;
  const H = isStory ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const displayFont = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
  const bodyFont = "'Inter', system-ui, sans-serif";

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

  const topPad = isStory ? 180 : 105;

  // Logo
  ctx.font = `800 50px ${displayFont}`;
  ctx.fillStyle = "#f2f0ec";
  ctx.fillText("APEX", 80, topPad);
  ctx.fillStyle = "#ff5c00";
  ctx.fillText("·LIFTS", 238, topPad);

  ctx.font = `500 24px ${bodyFont}`;
  ctx.fillStyle = "#b0b0b5";
  ctx.fillText("Science-backed · Zero guesswork", 80, topPad + 42);

  // Divider
  ctx.strokeStyle = "#252528";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(80, topPad + 76); ctx.lineTo(W - 80, topPad + 76); ctx.stroke();

  // Hero name
  const name = form.name ? `${form.name}'s` : "Your";
  ctx.font = `800 ${isStory ? 104 : 88}px ${displayFont}`;
  ctx.fillStyle = "#f2f0ec";
  ctx.fillText(name, 80, topPad + (isStory ? 230 : 192));
  ctx.fillStyle = "#ff5c00";
  ctx.fillText("Blueprint.", 80, topPad + (isStory ? 344 : 288));

  // Goal tag
  ctx.font = `600 30px ${bodyFont}`;
  ctx.fillStyle = "#b0b0b5";
  ctx.fillText(`${form.goal}${form.job ? `  ·  ${form.job}` : ""}`, 80, topPad + (isStory ? 410 : 338));

  // Stats
  const stats = [
    { n: results.targetCals.toLocaleString(), u: "kcal / day",  l: "Target Calories", c: "#ff5c00" },
    { n: results.tdee.toLocaleString(),       u: "kcal / day",  l: "Maintenance",     c: "#f2f0ec" },
    { n: `${results.proteinG}g`,              u: "protein / day", l: "Protein",       c: "#39d353" },
    { n: `${results.carbG}g / ${results.fatG}g`, u: "carbs / fat", l: "Carbs & Fat",  c: "#4a9eff" },
  ];

  const tileW = isStory ? W - 160 : 440;
  const tileH = isStory ? 175 : 180;
  const startX = 80;
  const startY = topPad + (isStory ? 485 : 395);

  stats.forEach((s, i) => {
    const col = isStory ? 0 : i % 2;
    const row = isStory ? i : Math.floor(i / 2);
    const tx = startX + col * (tileW + 40);
    const ty = startY + row * (tileH + (isStory ? 28 : 22));

    ctx.fillStyle = "#17171a";
    roundRect(ctx, tx, ty, tileW, tileH, 16);
    ctx.fill();

    ctx.strokeStyle = "#252528";
    ctx.lineWidth = 2;
    roundRect(ctx, tx, ty, tileW, tileH, 16);
    ctx.stroke();

    ctx.fillStyle = s.c;
    roundRect(ctx, tx, ty, tileW, 4, [16, 16, 0, 0]);
    ctx.fill();

    ctx.font = `800 ${isStory ? 66 : 58}px ${displayFont}`;
    ctx.fillStyle = s.c;
    ctx.fillText(String(s.n), tx + 28, ty + (isStory ? 84 : 80));

    ctx.font = `500 22px ${bodyFont}`;
    ctx.fillStyle = "#8a8a8f";
    ctx.fillText(s.u, tx + 28, ty + (isStory ? 118 : 114));

    ctx.font = `600 24px ${bodyFont}`;
    ctx.fillStyle = "#b0b0b5";
    ctx.fillText(s.l, tx + 28, ty + (isStory ? 154 : 152));
  });

  // Footer CTA
  const ctaY = H - (isStory ? 180 : 120);
  ctx.fillStyle = "#ff5c00";
  roundRect(ctx, 80, ctaY, W - 160, 84, 16);
  ctx.fill();

  ctx.font = `800 30px ${displayFont}`;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText("apexlifts.vercel.app  ·  Free Fitness OS", W / 2, ctaY + 52);
  ctx.textAlign = "left";
};

const triggerDownload = (canvas, format) => {
  const link = document.createElement("a");
  link.download = `apex-lifts-blueprint-${format}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
};

export default function ShareCard({ form, results }) {
  const canvasRef = useRef(null);
  const [format, setFormat] = useState("post"); // "post" | "story"

  useEffect(() => {
    if (!canvasRef.current) return;
    drawCard(canvasRef.current, form, results, format);
  }, [form, results, format]);

  const handleShare = () => {
    const canvas = canvasRef.current;
    drawCard(canvas, form, results, format);

    if (typeof navigator.share === "function") {
      canvas.toBlob((blob) => {
        if (!blob) { triggerDownload(canvas, format); return; }
        const file = new File([blob], `apex-lifts-blueprint-${format}.png`, { type: "image/png" });
        navigator
          .share({
            files: [file],
            title: `${form.name ? form.name + "'s" : "My"} Apex.Lifts Blueprint`,
            text: `${results.targetCals} kcal · ${results.proteinG}g protein — get yours free at apexlifts.vercel.app`,
          })
          .catch(() => triggerDownload(canvas, format));
      });
    } else {
      triggerDownload(canvas, format);
    }
  };

  const isMobile = typeof navigator !== "undefined" && /Mobi|Android/i.test(navigator.userAgent);

  return (
    <div className={styles.wrap}>
      <div className={styles.topBar}>
        <div className="section-label" style={{ marginBottom: 0, flex: 1 }}>Shareable Blueprint Card</div>
        <div className={styles.formatToggle} role="group" aria-label="Card format">
          <button
            type="button"
            className={`${styles.fmtBtn} ${format === "post" ? styles.fmtActive : ""}`}
            onClick={() => setFormat("post")}
          >
            Post 1:1
          </button>
          <button
            type="button"
            className={`${styles.fmtBtn} ${format === "story" ? styles.fmtActive : ""}`}
            onClick={() => setFormat("story")}
          >
            Story 9:16
          </button>
        </div>
      </div>

      <div className={`${styles.previewFrame} ${format === "story" ? styles.storyFrame : ""}`}>
        <canvas ref={canvasRef} className={styles.canvasPreview} />
      </div>

      <button type="button" className={`btn btn-primary ${styles.shareBtn}`} onClick={handleShare}>
        <span>{isMobile ? "📲" : "⬇️"}</span>{" "}
        {isMobile ? "Share my blueprint" : `Download ${format === "story" ? "Story" : "Post"} Card`}
      </button>
      <p className={styles.hint}>
        {format === "story" ? "1080×1920px · Instagram Stories & Reels" : "1080×1080px · Square post & WhatsApp"}
      </p>
    </div>
  );
}
