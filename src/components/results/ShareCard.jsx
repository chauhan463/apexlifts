import { startCard, roundRect, DISPLAY_FONT, BODY_FONT } from "../../utils/cardCanvas";
import CardPreview from "../CardPreview";

const drawPlan = (canvas, format, { form, results }) => {
  const { ctx, W, isStory, topPad } = startCard(canvas, format, "Science-backed · Zero guesswork");

  // Hero name
  const name = form.name ? `${form.name}'s` : "Your";
  ctx.font = `800 ${isStory ? 104 : 88}px ${DISPLAY_FONT}`;
  ctx.fillStyle = "#f2f0ec";
  ctx.fillText(name, 80, topPad + (isStory ? 230 : 192));
  ctx.fillStyle = "#ff5c00";
  ctx.fillText("Plan.", 80, topPad + (isStory ? 344 : 288));

  // Goal tag
  ctx.font = `600 30px ${BODY_FONT}`;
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

    ctx.font = `800 ${isStory ? 66 : 58}px ${DISPLAY_FONT}`;
    ctx.fillStyle = s.c;
    ctx.fillText(String(s.n), tx + 28, ty + (isStory ? 84 : 80));

    ctx.font = `500 22px ${BODY_FONT}`;
    ctx.fillStyle = "#8a8a8f";
    ctx.fillText(s.u, tx + 28, ty + (isStory ? 118 : 114));

    ctx.font = `600 24px ${BODY_FONT}`;
    ctx.fillStyle = "#b0b0b5";
    ctx.fillText(s.l, tx + 28, ty + (isStory ? 154 : 152));
  });
};

export default function ShareCard({ form, results }) {
  return (
    <CardPreview
      label="Share card"
      draw={drawPlan}
      data={{ form, results }}
      fileName="apex-lifts-plan"
      shareLabel="Share my plan"
      title={`${form.name ? form.name + "'s" : "My"} Apex.Lifts plan`}
      text={`${results.targetCals} kcal · ${results.proteinG}g protein — get yours free at apexlifts.vercel.app`}
    />
  );
}
