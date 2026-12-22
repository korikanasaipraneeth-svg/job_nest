/**
 * Browser-based AI Proctoring & Evidence Capture Utilities
 * Uses MediaPipe Face Landmarker (@mediapipe/tasks-vision) for real-time
 * face detection, multi-face detection, and 3D head-pose estimation.
 * Includes Web Audio API speech-like & environmental sound detection,
 * camera obstruction/low-light checks, temporal smoothing, and cooldowns.
 */

import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

let faceLandmarker = null;
let landmarkerInitPromise = null;
let landmarkerError = null;
let nativeDetector = null;

if (typeof window !== 'undefined' && 'FaceDetector' in window) {
  try {
    nativeDetector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 5 });
  } catch {
    nativeDetector = null;
  }
}

/**
 * Initialize MediaPipe Face Landmarker once and cache the instance.
 * Returns { ready: boolean, model: 'mediapipe' | 'native' | 'none', error?: string }
 */
export async function initVideoProctor() {
  if (faceLandmarker) {
    return { ready: true, model: 'mediapipe' };
  }
  if (!landmarkerInitPromise) {
    landmarkerInitPromise = (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );
        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numFaces: 4,
          minFaceDetectionConfidence: 0.55,
          minFacePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
          outputFacialTransformationMatrixes: true,
        });
        landmarkerError = null;
        return { ready: true, model: 'mediapipe' };
      } catch (err) {
        landmarkerError = err?.message || 'Failed to initialize MediaPipe Face Landmarker';
        if (nativeDetector) {
          return { ready: true, model: 'native', error: landmarkerError };
        }
        return { ready: false, model: 'none', error: landmarkerError };
      }
    })();
  }
  return landmarkerInitPromise;
}

export function disposeVideoProctor() {
  if (faceLandmarker) {
    try {
      faceLandmarker.close();
    } catch {
      // ignore
    }
    faceLandmarker = null;
  }
  landmarkerInitPromise = null;
}

/**
 * Compute luminance & variance to detect camera obstruction or severe low light.
 */
function checkFrameVisibility(ctx, w, h) {
  const { data } = ctx.getImageData(0, 0, w, h);
  let sum = 0;
  let sumSq = 0;
  const step = 4; // sample every 4th pixel for speed
  let count = 0;

  for (let i = 0; i < data.length; i += 4 * step) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sum += lum;
    sumSq += lum * lum;
    count += 1;
  }

  const mean = count > 0 ? sum / count : 0;
  const variance = count > 0 ? sumSq / count - mean * mean : 0;
  const stdDev = Math.sqrt(Math.max(0, variance));

  // Completely covered / black / uniform lens
  if (mean < 12 || stdDev < 6) {
    return { obstructed: true, lowLight: mean < 25, mean, stdDev };
  }
  return { obstructed: false, lowLight: mean < 38, mean, stdDev };
}

/**
 * Estimate head pose (yaw, pitch) from MediaPipe 468 landmarks.
 * Returns { yawDeg, pitchDeg, headPose }
 */
function estimateHeadPoseFromLandmarks(landmarks) {
  // Key landmarks: nose tip (1), chin (152), left eye outer (33), right eye outer (263),
  // left mouth (61), right mouth (291)
  const nose = landmarks[1];
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const chin = landmarks[152];
  const forehead = landmarks[10];

  if (!nose || !leftEye || !rightEye || !chin || !forehead) {
    return { yawDeg: 0, pitchDeg: 0, headPose: 'STRAIGHT' };
  }

  const eyeMidX = (leftEye.x + rightEye.x) / 2;
  const eyeMidY = (leftEye.y + rightEye.y) / 2;
  const eyeDist = Math.max(0.01, Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y));

  // Horizontal offset of nose relative to eye midpoint normalized by inter-ocular distance
  const yawNorm = (nose.x - eyeMidX) / eyeDist;
  const yawDeg = yawNorm * 55; // approximate degrees

  // Vertical ratio: nose relative to forehead-chin span
  const faceHeight = Math.max(0.01, chin.y - forehead.y);
  const noseVertRatio = (nose.y - eyeMidY) / faceHeight;
  // Neutral is ~0.22-0.30
  const pitchDeg = (noseVertRatio - 0.25) * 90;

  let headPose = 'STRAIGHT';
  if (yawDeg < -18) headPose = 'LOOKING_RIGHT'; // mirrored webcam
  else if (yawDeg > 18) headPose = 'LOOKING_LEFT';
  else if (pitchDeg > 18) headPose = 'LOOKING_DOWN';
  else if (pitchDeg < -16) headPose = 'LOOKING_UP';

  return { yawDeg: Math.round(yawDeg), pitchDeg: Math.round(pitchDeg), headPose };
}

/**
 * Analyze a single video frame using MediaPipe Face Landmarker (or native FaceDetector fallback).
 */
export async function analyzeVideoFrame(videoEl, workCanvas, timestampMs = performance.now()) {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
    return { status: 'UNAVAILABLE', faceCount: 0, headPose: 'UNKNOWN', confidence: 0 };
  }

  const w = 320;
  const h = 240;
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(videoEl, 0, 0, w, h);

  const visibility = checkFrameVisibility(ctx, w, h);
  if (visibility.obstructed) {
    return {
      status: 'CAMERA_OBSTRUCTION',
      faceCount: 0,
      headPose: 'OBSTRUCTED',
      confidence: 0.92,
      lowLight: visibility.lowLight,
    };
  }

  if (faceLandmarker) {
    try {
      const result = faceLandmarker.detectForVideo(videoEl, timestampMs);
      const faces = result?.faceLandmarks || [];
      if (faces.length === 0) {
        return {
          status: 'FACE_NOT_DETECTED',
          faceCount: 0,
          headPose: 'ABSENT',
          confidence: 0.9,
          lowLight: visibility.lowLight,
        };
      }
      if (faces.length > 1) {
        return {
          status: 'MULTIPLE_FACES',
          faceCount: faces.length,
          headPose: 'MULTIPLE',
          confidence: 0.94,
          lowLight: visibility.lowLight,
        };
      }

      const pose = estimateHeadPoseFromLandmarks(faces[0]);
      return {
        status: 'FACE_PRESENT',
        faceCount: 1,
        headPose: pose.headPose,
        yawDeg: pose.yawDeg,
        pitchDeg: pose.pitchDeg,
        confidence: 0.92,
        lowLight: visibility.lowLight,
      };
    } catch {
      // Fall through to native detector if available
    }
  }

  if (nativeDetector) {
    try {
      const faces = await nativeDetector.detect(workCanvas);
      if (faces.length === 0) {
        return { status: 'FACE_NOT_DETECTED', faceCount: 0, headPose: 'ABSENT', confidence: 0.85, lowLight: visibility.lowLight };
      }
      if (faces.length > 1) {
        return { status: 'MULTIPLE_FACES', faceCount: faces.length, headPose: 'MULTIPLE', confidence: 0.88, lowLight: visibility.lowLight };
      }
      const box = faces[0].boundingBox;
      const cx = (box.x + box.width / 2) / w;
      const cy = (box.y + box.height / 2) / h;
      let headPose = 'STRAIGHT';
      if (cx < 0.32) headPose = 'LOOKING_RIGHT';
      else if (cx > 0.68) headPose = 'LOOKING_LEFT';
      else if (cy > 0.7) headPose = 'LOOKING_DOWN';
      else if (cy < 0.24) headPose = 'LOOKING_UP';

      return { status: 'FACE_PRESENT', faceCount: 1, headPose, confidence: 0.85, lowLight: visibility.lowLight };
    } catch {
      // Fall through
    }
  }

  return { status: 'ML_UNAVAILABLE', faceCount: 0, headPose: 'UNKNOWN', confidence: 0 };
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

/**
 * Web Audio API Proctor for speech-like activity & environmental sound detection.
 * Includes adaptive noise floor, minimum duration, and cooldown management.
 */
export class AudioProctor {
  constructor({ onEvent, onLevel } = {}) {
    this.onEvent = onEvent;
    this.onLevel = onLevel;
    this.audioCtx = null;
    this.analyser = null;
    this.source = null;
    this.timer = null;
    this.noiseFloor = 18;
    this.speechFrames = 0;
    this.envFrames = 0;
    this.lastEventAt = {};
  }

  start(stream) {
    this.stop();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !stream || stream.getAudioTracks().length === 0) {
      return false;
    }
    try {
      this.audioCtx = new AudioCtx();
      this.source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.75;
      this.source.connect(this.analyser);

      const bins = new Uint8Array(this.analyser.frequencyBinCount);
      this.timer = setInterval(() => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(bins);

        // Overall RMS-like level
        const totalAvg = bins.reduce((a, b) => a + b, 0) / bins.length;
        if (this.onLevel) this.onLevel(Math.min(100, Math.round((totalAvg / 128) * 100)));

        // Speech band (~300Hz - 3400Hz): bins 3..38 at 48kHz/512
        const voiceBins = bins.slice(3, 38);
        const voiceAvg = voiceBins.reduce((a, b) => a + b, 0) / voiceBins.length;

        // Slowly adapt noise floor when quiet
        if (voiceAvg < this.noiseFloor + 8) {
          this.noiseFloor = this.noiseFloor * 0.92 + voiceAvg * 0.08;
        }

        const speechThreshold = Math.max(36, this.noiseFloor + 20);
        const envThreshold = Math.max(48, this.noiseFloor + 30);

        const now = Date.now();
        if (voiceAvg > speechThreshold) {
          this.speechFrames += 1;
          if (this.speechFrames >= 4) {
            // ~2 seconds of sustained speech-like activity
            this.speechFrames = 0;
            if (!this.lastEventAt.SPEECH_LIKE_ACTIVITY || now - this.lastEventAt.SPEECH_LIKE_ACTIVITY > 15000) {
              this.lastEventAt.SPEECH_LIKE_ACTIVITY = now;
              const confidence = Math.min(0.95, Number((0.65 + (voiceAvg - speechThreshold) / 100).toFixed(2)));
              this.onEvent?.({
                type: 'SPEECH_LIKE_ACTIVITY',
                confidence,
                durationSeconds: 2,
                details: 'External speech-like audio detected. Please ensure you are in a quiet environment.',
              });
            }
          }
        } else {
          this.speechFrames = Math.max(0, this.speechFrames - 1);
        }

        if (totalAvg > envThreshold) {
          this.envFrames += 1;
          if (this.envFrames >= 5) {
            this.envFrames = 0;
            if (!this.lastEventAt.EXTERNAL_AUDIO || now - this.lastEventAt.EXTERNAL_AUDIO > 20000) {
              this.lastEventAt.EXTERNAL_AUDIO = now;
              const confidence = Math.min(0.92, Number((0.6 + (totalAvg - envThreshold) / 100).toFixed(2)));
              this.onEvent?.({
                type: 'EXTERNAL_AUDIO',
                confidence,
                durationSeconds: 2.5,
                details: 'Significant environmental sound detected. Please minimize background noise.',
              });
            }
          }
        } else {
          this.envFrames = Math.max(0, this.envFrames - 1);
        }
      }, 500);
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // ignore
      }
      this.source = null;
    }
    this.analyser = null;
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
