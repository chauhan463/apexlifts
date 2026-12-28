// Muscle outlines traced over the figures in src/assets/anatomy, in an 800×1400 space.
// The figures are symmetrical around x = 400, so each outline is drawn once for the left
// of the picture and mirrored. If the pictures are ever replaced, retrace these.
//
// cloth: the muscle sits under clothing on "both" sides, or only the "left"/"right" of
// the picture. Dark fabric needs a different blend for the highlight to show.
// only: the outline exists on one side of the picture.
const FRONT = [
  { muscle: "shoulders", at: "190,238 215,226 245,221 275,226 300,240 306,253 276,266 254,294 243,290 232,268 212,252" },
  { muscle: "chest", at: "314,258 350,262 392,272 396,320 395,358 384,382 360,392 330,389 308,378 293,355 280,330 264,310 253,298 272,270" },
  { muscle: "biceps", at: "118,260 126,244 146,234 166,233 188,243 210,255 228,271 240,292 225,299 200,293 170,297 140,292 122,278" },
  { muscle: "triceps", at: "112,304 150,305 200,300 240,304 243,328 225,337 190,345 150,346 115,335 88,318" },
  { muscle: "forearms", cloth: "right", at: "80,146 102,151 124,156 119,200 111,240 98,272 72,284 46,265 48,220 60,182" },
  { muscle: "back", at: "234,346 256,356 284,374 281,400 282,430 289,456 270,424 250,390" },
  { muscle: "abs", at: "394,394 350,399 335,414 340,436 346,455 344,485 350,520 353,548 353,574 364,594 394,597" },
  { muscle: "quads", at: "245,814 245,850 252,884 263,910 282,897 291,896 303,920 313,941 330,945 345,925 352,890 362,855 370,824 330,822 290,818" },
  { muscle: "quads", cloth: "both", at: "262,690 250,740 243,788 300,802 384,804 388,768 368,715 325,675 285,670" },
  { muscle: "calves", at: "305,1040 329,1006 339,1048 340,1078 328,1108 313,1138 304,1108" },
  { muscle: "calves", at: "250,1003 239,1030 234,1060 238,1094 246,1118 250,1060" },
];

const BACK = [
  { muscle: "back", at: "394,206 352,203 302,223 272,243 296,262 301,282 288,301 242,319 229,332 233,360 246,396 266,440 290,480 302,508 322,505 345,519 374,480 394,446" },
  { muscle: "back", at: "394,456 377,486 352,522 362,552 376,574 394,577" },
  { muscle: "shoulders", at: "167,310 173,285 190,263 215,248 245,246 268,251 289,263 295,280 284,293 250,302 215,313 190,313" },
  { muscle: "triceps", at: "162,322 195,315 217,326 224,346 232,370 225,394 200,414 170,429 152,426 154,405 130,404 102,417 84,428 93,400 111,366 127,340" },
  { muscle: "forearms", only: "left", at: "80,446 110,430 146,438 158,452 146,474 116,487" },
  { muscle: "forearms", only: "left", cloth: "left", at: "152,476 168,444 190,470 215,500 250,529 238,560 200,549 150,519 120,492" },
  { muscle: "forearms", only: "right", at: "80,446 110,430 150,440 168,442 190,470 212,498 227,511 206,546 180,534 150,516 115,489" },
  { muscle: "glutes", cloth: "both", at: "392,626 342,624 297,640 279,690 286,734 320,751 364,754 392,744" },
  { muscle: "hamstrings", at: "252,850 300,860 376,861 367,900 354,934 340,962 325,973 310,970 293,950 283,935 268,929 256,890" },
  { muscle: "hamstrings", cloth: "both", at: "262,772 320,768 386,772 390,848 310,850 246,834" },
  { muscle: "calves", at: "277,971 260,1000 239,1040 233,1075 239,1114 260,1136 280,1128 292,1106 305,1134 318,1146 335,1110 341,1075 335,1030 329,1002 312,986 300,972" },
];

// Smooth closed curve through the points (Catmull-Rom, written as cubic Béziers).
function toPath(points) {
  const n = points.length;
  const p = (i) => points[(i + n) % n];
  const r = (v) => Math.round(v * 10) / 10;
  let d = `M${p(0).join(" ")}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
              c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c].map(r).join(" ")}`;
  }
  return `${d}Z`;
}

function expand(regions) {
  return regions.flatMap(({ muscle, at, cloth, only }) => {
    const left = at.split(" ").map((pair) => pair.split(",").map(Number));
    return ["left", "right"]
      .filter((side) => !only || only === side)
      .map((side) => ({
        muscle,
        cloth: cloth === "both" || cloth === side,
        d: toPath(side === "left" ? left : left.map(([x, y]) => [800 - x, y])),
      }));
  });
}

export const FRONT_REGIONS = expand(FRONT);
export const BACK_REGIONS = expand(BACK);
