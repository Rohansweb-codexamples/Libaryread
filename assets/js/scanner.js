/*
  Barcode scanning.
  Uses the browser's BarcodeDetector API where it exists (Chrome, Edge, Android
  browsers) and degrades to a still-image scan or plain ISBN entry elsewhere.
*/

import { normalizeIsbn } from "./books.js";

export function scannerSupported() {
  return typeof window !== "undefined" && "BarcodeDetector" in window;
}

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"];

async function buildDetector() {
  if (!scannerSupported()) return null;
  let formats = FORMATS;
  try {
    const supported = await window.BarcodeDetector.getSupportedFormats();
    const usable = FORMATS.filter((format) => supported.includes(format));
    if (usable.length) formats = usable;
  } catch {
    /* keep the full list */
  }
  return new window.BarcodeDetector({ formats });
}

function pickIsbn(codes = []) {
  for (const code of codes) {
    const candidate = normalizeIsbn(code.rawValue || "");
    if (candidate.length === 13 || candidate.length === 10) return candidate;
  }
  return "";
}

/**
 * Start a camera preview and call onDetect(isbn) as soon as a barcode reads.
 * Returns { stop, hasDetector } — always call stop() when leaving the screen.
 */
export async function startScanner(video, { onDetect, onStatus } = {}) {
  if (!navigator.mediaDevices?.getUserMedia) {
    const error = new Error("This browser has no camera access. Enter the ISBN by hand instead.");
    error.code = "no-camera";
    throw error;
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }
    });
  } catch (error) {
    const wrapped = new Error(
      error?.name === "NotAllowedError"
        ? "Camera access was blocked. Allow the camera in your browser settings, or enter the ISBN by hand."
        : "No camera was found. Enter the ISBN by hand instead."
    );
    wrapped.code = "no-camera";
    throw wrapped;
  }

  video.srcObject = stream;
  video.setAttribute("playsinline", "");
  video.muted = true;
  await video.play().catch(() => {});

  const detector = await buildDetector();
  onStatus?.(detector ? "scanning" : "manual");

  let stopped = false;
  let timer = null;

  const tick = async () => {
    if (stopped) return;
    if (detector && video.readyState >= 2) {
      try {
        const codes = await detector.detect(video);
        const isbn = pickIsbn(codes);
        if (isbn) {
          onDetect?.(isbn);
          return;
        }
      } catch {
        /* frame not ready — keep scanning */
      }
    }
    timer = setTimeout(tick, 320);
  };
  tick();

  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  };

  return { stop, hasDetector: Boolean(detector) };
}

/** Scan a barcode from a photo, for browsers without live camera detection. */
export async function scanImageFile(file) {
  if (!scannerSupported()) return "";
  const detector = await buildDetector();
  if (!detector) return "";
  const bitmap = await createImageBitmap(file);
  try {
    const codes = await detector.detect(bitmap);
    return pickIsbn(codes);
  } finally {
    bitmap.close?.();
  }
}
