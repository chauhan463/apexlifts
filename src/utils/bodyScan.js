// Finds a body in a photo, on this device. The photo is never sent or stored.
// This file and what it imports are only downloaded when someone picks a photo.
//
// Keep @mediapipe/tasks-vision at 0.10.21: version 1.5.0 contains code that logs usage to Google.
import { PoseLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url";
import wasmBinaryPath from "../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url";
import { measureOutline } from "./silhouette";

const MAX_SIDE = 1024;
const MODEL = `${import.meta.env.BASE_URL}body-scan/pose_landmarker_lite.task`;

let loading = null;
const loadFinder = () => {
  loading ??= PoseLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    { baseOptions: { modelAssetPath: MODEL, delegate: "CPU" }, runningMode: "IMAGE", numPoses: 2, outputSegmentationMasks: true },
  ).catch((e) => { loading = null; throw e; });
  return loading;
};

async function toCanvas(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas;
}

function drawLine(canvas, { row, from, to }) {
  const ctx = canvas.getContext("2d");
  const thick = Math.max(3, canvas.height * 0.006);
  ctx.fillStyle = "#ff5c00";
  ctx.fillRect(from, row - thick / 2, to - from, thick);
}

// `view`: "front" or "side". Returns { size, canvas } or { error }. Throws if the finder can't load.
export async function scanPhoto(file, view) {
  let canvas;
  try { canvas = await toCanvas(file); } catch { return { error: "Couldn't open that photo. Try a JPG or PNG." }; }
  const finder = await loadFinder();
  const result = finder.detect(canvas);
  try {
    if (result.landmarks.length === 0) return { error: "Couldn't find a person. Try a plainer background and better light." };
    if (result.landmarks.length > 1) return { error: "Only one person should be in the photo." };
    const mask = result.segmentationMasks[0];
    const { width, height } = mask;
    const found = measureOutline(mask.getAsFloat32Array(), width, height, result.landmarks[0], view);
    if (found.error) return found;
    const scale = canvas.height / height;
    drawLine(canvas, { row: found.row * scale, from: found.from * scale, to: found.to * scale });
    return { size: found.size, canvas };
  } finally {
    result.segmentationMasks?.forEach((mask) => mask.close());
  }
}
