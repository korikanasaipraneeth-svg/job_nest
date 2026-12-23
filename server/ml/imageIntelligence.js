import crypto from 'crypto';
import { createRequire } from 'module';
import { analyzePostNLP } from './nlpEngine.js';

const require = createRequire(import.meta.url);

export function computeImageHash(dataUrlOrBuffer) {
  if (!dataUrlOrBuffer) return null;
  const str = typeof dataUrlOrBuffer === 'string' ? dataUrlOrBuffer : dataUrlOrBuffer.toString('base64');
  return crypto.createHash('sha256').update(str.slice(0, 12000)).digest('hex').slice(0, 16);
}

/**
 * Runs OCR & recruitment-poster intelligence on an uploaded image data URL.
 * Gracefully degrades if Tesseract worker is unavailable or image is non-text.
 */
export async function analyzeUploadedImage({ dataUrl, filename = '', mimeType = '' }) {
  const hash = computeImageHash(dataUrl);
  const result = {
    imageHash: hash,
    ocrText: '',
    isRecruitmentPoster: false,
    suggestedCategory: 'text',
    extractedSkills: [],
    extractedLocations: [],
    extractedSalary: null,
    extractedExperience: null,
    suggestedAltText: filename ? `Uploaded image: ${filename}` : 'Post image',
  };

  if (!dataUrl || !String(mimeType).startsWith('image/')) {
    return result;
  }

  try {
    const Tesseract = require('tesseract.js');
    const ocrRes = await Tesseract.recognize(dataUrl, 'eng', {
      logger: () => {},
    });
    const rawText = String(ocrRes?.data?.text || '').replace(/\s+/g, ' ').trim();
    result.ocrText = rawText.slice(0, 1200);

    if (rawText.length > 15) {
      const nlp = analyzePostNLP(rawText);
      result.extractedSkills = nlp.skills;
      result.extractedLocations = nlp.locations;
      result.extractedSalary = nlp.salary;
      result.extractedExperience = nlp.experience;
      result.suggestedCategory = nlp.category;
      result.isRecruitmentPoster = ['hiring', 'internship', 'job_opportunity'].includes(nlp.category);
      if (result.isRecruitmentPoster) {
        result.suggestedAltText = `Recruitment poster (${nlp.category.replace('_', ' ')})${nlp.skills.length ? ` mentioning ${nlp.skills.slice(0, 4).join(', ')}` : ''}`;
      }
    }
  } catch {
    // Graceful fallback: OCR is optional enhancement
  }

  return result;
}
