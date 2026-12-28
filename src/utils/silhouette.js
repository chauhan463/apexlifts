// Measures a waist from the outline of a body in a front and a side photo.

// MediaPipe pose landmark numbers, left and right
const SHOULDERS = [11, 12], ELBOWS = [13, 14], WRISTS = [15, 16], HIPS = [23, 24], ANKLES = [27, 28];
const WAIST_LEVEL = 0.25; // from the hip joints towards the shoulders: about the top of the hip bone

const middle = (points, [a, b]) => ({ x: (points[a].x + points[b].x) / 2, y: (points[a].y + points[b].y) / 2 });

// `mask` holds one value per pixel, above 0.5 on the body. `points` are landmarks from 0 to 1.
// Returns { size, row, from, to, top, bottom } where size is the waist's width (or depth, from
// the side) divided by the body's height, or { error } saying how to retake the photo.
export function measureOutline(mask, width, height, points, view) {
  const on = (x, y) => mask[y * width + x] > 0.5;
  const rowCount = (y) => { let n = 0; for (let x = 0; x < width; x++) n += on(x, y); return n; };
  const enough = Math.max(2, width * 0.01);
  let top = 0;
  while (top < height && rowCount(top) < enough) top++;
  let bottom = height - 1;
  while (bottom > top && rowCount(bottom) < enough) bottom--;
  const tall = bottom - top;

  const shoulder = middle(points, SHOULDERS);
  const hip = middle(points, HIPS);
  const ankle = middle(points, ANKLES);
  const edge = height * 0.005;
  if (tall < height * 0.4) return { error: "Move closer, or crop the photo, so you fill most of it." };
  if (top <= edge || bottom >= height - 1 - edge || ankle.y > 0.99) return { error: "Get your whole body in, from head to feet, with a little space around you." };
  // Standing upright, hips sit near the middle of the body.
  const hipLevel = (hip.y * height - top) / tall;
  if (!(shoulder.y < hip.y && hip.y < ankle.y) || hipLevel < 0.38 || hipLevel > 0.62) return { error: "Stand up straight, facing level with the camera." };

  const across = (Math.abs(points[SHOULDERS[0]].x - points[SHOULDERS[1]].x) * width) / tall;
  if (view === "front" && across < 0.13) return { error: "Face the camera for this photo." };
  if (view === "side" && across > 0.12) return { error: "Turn fully sideways for this photo." };

  const y = hip.y + (shoulder.y - hip.y) * WAIST_LEVEL;
  const centre = Math.round((hip.x + (shoulder.x - hip.x) * WAIST_LEVEL) * width);
  const runs = [];
  for (let row = Math.round(y * height - tall * 0.008); row <= y * height + tall * 0.008; row++) {
    if (!on(centre, row)) continue;
    let from = centre;
    while (from > 0 && on(from - 1, row)) from--;
    let to = centre;
    while (to < width - 1 && on(to + 1, row)) to++;
    runs.push({ row, from, to });
  }
  if (runs.length === 0) return { error: "Couldn't find your waist. Try a plainer background and better light." };
  runs.sort((a, b) => (a.to - a.from) - (b.to - b.from));
  const run = runs[runs.length >> 1];

  // An arm that touches the body would be counted as waist.
  if (view === "front") {
    const touching = [0, 1].some((side) => {
      const joints = [points[SHOULDERS[side]], points[ELBOWS[side]], points[WRISTS[side]]];
      return [[0, 1], [1, 2]].some(([a, b]) => {
        const [p, q] = [joints[a], joints[b]];
        if ((p.y - y) * (q.y - y) > 0 || p.y === q.y) return false;
        const x = (p.x + ((y - p.y) / (q.y - p.y)) * (q.x - p.x)) * width;
        return x >= run.from && x <= run.to;
      });
    });
    if (touching) return { error: "Hold your arms away from your sides, so there's a gap at your waist." };
  }
  return { size: (run.to - run.from + 1) / tall, row: run.row, from: run.from, to: run.to, top, bottom };
}

// Around an ellipse with this width and depth (Ramanujan).
export function waistFromPhotos(frontSize, sideSize, heightCm) {
  const a = (frontSize * heightCm) / 2;
  const b = (sideSize * heightCm) / 2;
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
}
