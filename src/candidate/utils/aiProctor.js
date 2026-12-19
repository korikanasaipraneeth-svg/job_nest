/**
 * Browser-based AI Proctoring & Evidence Capture Utilities
 * Uses native FaceDetector API when available, with a deterministic
 * canvas pixel-region & centroid fallback for universal browser support.
 */

let nativeDetector = null;
if (typeof window !== 'undefined' && 'FaceDetector' in window) {
  try {
    nativeDetector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 5 });
  } catch {
    nativeDetector = null;
  }
}

export async function analyzeVideoFrame(videoEl, workCanvas) {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
    return { status: 'UNAVAILABLE', faceCount: 0, headPose: 'UNKNOWN', confidence: 0 };
  }

  const w = 160;
  const h = 120;
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(videoEl, 0, 0, w, h);

  if (nativeDetector) {
    try {
      const faces = await nativeDetector.detect(workCanvas);
      if (faces.length === 0) {
        return { status: 'FACE_NOT_DETECTED', faceCount: 0, headPose: 'ABSENT', confidence: 0.9 };
      }
      if (faces.length > 1) {
        return { status: 'MULTIPLE_PERSON_DETECTED', faceCount: faces.length, headPose: 'MULTIPLE', confidence: 0.92 };
      }
      const box = faces[0].boundingBox;
      const cx = (box.x + box.width / 2) / w;
      const cy = (box.y + box.height / 2) / h;
      let headPose = 'STRAIGHT';
      if (cx < 0.34) headPose = 'LOOKING_RIGHT';
      else if (cx > 0.66) headPose = 'LOOKING_LEFT';
      else if (cy > 0.68) headPose = 'LOOKING_DOWN';
      else if (cy < 0.25) headPose = 'LOOKING_UP';

      return { status: 'FACE_PRESENT', faceCount: 1, headPose, confidence: 0.9, cx, cy };
    } catch {
      // Fall through to canvas analyzer
    }
  }

  // Deterministic canvas skin-region & centroid analyzer
  const { data } = ctx.getImageData(0, 0, w, h);
  let skinPixels = 0;
  let sumX = 0;
  let sumY = 0;
  let leftCluster = 0;
  let rightCluster = 0;

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Standard YCbCr-approximated skin-tone bounds
      const isSkin =
        r > 75 &&
        g > 40 &&
        b > 20 &&
        r > g &&
        r > b &&
        Math.abs(r - g) > 12 &&
        r - Math.min(g, b) > 15;
      if (isSkin) {
        skinPixels += 1;
        sumX += x;
        sumY += y;
        if (x < w * 0.4) leftCluster += 1;
        else if (x > w * 0.6) rightCluster += 1;
      }
    }
  }

  const totalSampled = (w / 2) * (h / 2);
  const skinRatio = skinPixels / totalSampled;

  if (skinRatio < 0.03) {
    return { status: 'FACE_NOT_DETECTED', faceCount: 0, headPose: 'ABSENT', confidence: 0.82 };
  }

  // Detect two distinct large clusters on opposite sides
  if (leftCluster > 120 && rightCluster > 120 && Math.abs(leftCluster - rightCluster) < 180) {
    return { status: 'MULTIPLE_PERSON_DETECTED', faceCount: 2, headPose: 'MULTIPLE', confidence: 0.72 };
  }

  const cx = sumX / skinPixels / w;
  const cy = sumY / skinPixels / h;
  let headPose = 'STRAIGHT';
  if (cx < 0.35) headPose = 'LOOKING_RIGHT';
  else if (cx > 0.65) headPose = 'LOOKING_LEFT';
  else if (cy > 0.68) headPose = 'LOOKING_DOWN';
  else if (cy < 0.25) headPose = 'LOOKING_UP';

  return { status: 'FACE_PRESENT', faceCount: 1, headPose, confidence: 0.78, cx, cy };
}

export function captureEvidenceFrame(videoEl) {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(640, videoEl.videoWidth);
  canvas.height = Math.round((canvas.width / videoEl.videoWidth) * videoEl.videoHeight);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.75);
}
