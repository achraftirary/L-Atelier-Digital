import vision from '@google-cloud/vision';
import { Jimp } from 'jimp';

interface PhotoQualityMetrics {
  brightness: number;
  contrast: number;
  edgeDensity: number;
}

export interface PhotoValidationResult {
  isValid: boolean;
  reasons: string[];
  labels?: string[];
  metrics: PhotoQualityMetrics;
}

const SUBJECT_KEYWORDS = [
  'furniture',
  'cabinetry',
  'cabinet',
  'wood',
  'interior design',
  'kitchen',
  'wardrobe',
  'construction',
  'building',
  'site',
  'room',
  'shelf',
  'menuiserie',
  'chantier',
  'mobilier',
  'placard',
  'amenagement',
];

const DARKNESS_THRESHOLD = Number(process.env.SMART_VALIDATOR_DARKNESS_THRESHOLD ?? 35);
const CONTRAST_THRESHOLD = Number(process.env.SMART_VALIDATOR_CONTRAST_THRESHOLD ?? 14);
const EDGE_DENSITY_THRESHOLD = Number(process.env.SMART_VALIDATOR_EDGE_THRESHOLD ?? 10);
const STRICT_ALL_IMAGES = (process.env.SMART_VALIDATOR_STRICT_ALL_IMAGES ?? 'true') === 'true';
const VISION_PROVIDER = process.env.SMART_VALIDATOR_PROVIDER ?? 'local';

type VisionClient = InstanceType<typeof vision.ImageAnnotatorClient>;

let visionClient: VisionClient | null = null;

const normalizeDataUrl = (value: string) => {
  const trimmed = value.trim();
  const commaIndex = trimmed.indexOf(',');

  if (trimmed.startsWith('data:image/') && commaIndex > -1) {
    return Buffer.from(trimmed.substring(commaIndex + 1), 'base64');
  }

  if (/^[A-Za-z0-9+/=\s]+$/.test(trimmed)) {
    return Buffer.from(trimmed, 'base64');
  }

  throw new Error('Format image invalide. Un data URL/base64 est requis.');
};

const getVisionClient = () => {
  if (!visionClient) {
    visionClient = new vision.ImageAnnotatorClient();
  }
  return visionClient;
};

const buildLuminanceArray = (pixels: Uint8Array) => {
  const luminance: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    luminance.push(0.299 * r + 0.587 * g + 0.114 * b);
  }
  return luminance;
};

const computeMetrics = (image: { bitmap: { data: Buffer | Uint8Array; width: number; height: number } }): PhotoQualityMetrics => {
  const { data, width, height } = image.bitmap;
  const luminance = buildLuminanceArray(data);

  const brightness = luminance.reduce((sum, value) => sum + value, 0) / Math.max(luminance.length, 1);

  const variance = luminance.reduce((sum, value) => sum + (value - brightness) ** 2, 0) / Math.max(luminance.length, 1);
  const contrast = Math.sqrt(variance);

  let edgeCount = 0;
  let comparisons = 0;

  // Fast focus proxy: neighbor luminance deltas on a subsampled grid.
  for (let y = 0; y < height - 1; y += 2) {
    for (let x = 0; x < width - 1; x += 2) {
      const idx = y * width + x;
      const right = idx + 1;
      const down = idx + width;
      const gx = Math.abs(luminance[idx] - luminance[right]);
      const gy = Math.abs(luminance[idx] - luminance[down]);
      const grad = gx + gy;
      if (grad > 30) {
        edgeCount += 1;
      }
      comparisons += 1;
    }
  }

  const edgeDensity = comparisons > 0 ? (edgeCount / comparisons) * 100 : 0;

  return {
    brightness,
    contrast,
    edgeDensity,
  };
};

const localSubjectHeuristic = (metrics: PhotoQualityMetrics) => {
  // Reject mostly uniform, texture-less frames typical of black/blurred/off-topic photos.
  return metrics.contrast >= CONTRAST_THRESHOLD && metrics.edgeDensity >= EDGE_DENSITY_THRESHOLD;
};

const checkPhotoWithGoogleVision = async (buffer: Buffer) => {
  const client = getVisionClient();
  const [result] = await client.labelDetection({ image: { content: buffer } });
  const labels = (result.labelAnnotations ?? []).map((label: { description?: string | null }) =>
    String(label.description ?? '').toLowerCase()
  );
  const hasRelevantLabel = labels.some((label) => SUBJECT_KEYWORDS.some((keyword) => label.includes(keyword)));

  return {
    labels,
    hasRelevantLabel,
  };
};

export const validatePhotoData = async (imageData: string): Promise<PhotoValidationResult> => {
  const reasons: string[] = [];
  const buffer = normalizeDataUrl(imageData);
  const image = await Jimp.read(buffer);

  const metrics = computeMetrics(image);

  if (metrics.brightness < DARKNESS_THRESHOLD) {
    reasons.push('Photo trop sombre.');
  }

  if (metrics.contrast < CONTRAST_THRESHOLD) {
    reasons.push('Photo avec contraste insuffisant.');
  }

  if (metrics.edgeDensity < EDGE_DENSITY_THRESHOLD) {
    reasons.push('Photo potentiellement floue ou hors sujet (trop peu de details).');
  }

  let labels: string[] = [];
  if (VISION_PROVIDER === 'google') {
    try {
      const visionResult = await checkPhotoWithGoogleVision(buffer);
      labels = visionResult.labels;
      if (!visionResult.hasRelevantLabel) {
        reasons.push('Photo non reconnue comme mobilier/chantier.');
      }
    } catch (error) {
      // If cloud vision is unavailable, fallback still enforces quality checks.
      console.warn('Google Vision indisponible, fallback local actif:', error);
      if (!localSubjectHeuristic(metrics)) {
        reasons.push('Photo non conforme au controle local de scene chantier.');
      }
    }
  } else if (!localSubjectHeuristic(metrics)) {
    reasons.push('Photo non conforme au controle local de scene chantier.');
  }

  return {
    isValid: reasons.length === 0,
    reasons,
    labels,
    metrics,
  };
};

export const validateObservationImages = async (imageUrls: string[]) => {
  const results = await Promise.all(imageUrls.map((image) => validatePhotoData(image)));

  const invalid = results
    .map((result, index) => ({ result, index }))
    .filter(({ result }) => !result.isValid);

  const hasInvalidImage = invalid.length > 0;
  const hasAnyValidImage = results.some((result) => result.isValid);

  const shouldReject = STRICT_ALL_IMAGES ? hasInvalidImage : !hasAnyValidImage;

  return {
    shouldReject,
    details: invalid.map(({ result, index }) => ({
      imageIndex: index,
      reasons: result.reasons,
      metrics: result.metrics,
      labels: result.labels,
    })),
  };
};
