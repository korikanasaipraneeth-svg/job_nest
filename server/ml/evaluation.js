import { MODEL_VERSION } from './feedRanker.js';

/**
 * Evaluates a ranked list of post IDs against ground-truth relevant post IDs.
 */
export function evaluateRecommendations(rankedIds = [], relevantSet = new Set(), k = 5) {
  const topK = rankedIds.slice(0, k);
  const hits = topK.filter((id) => relevantSet.has(id)).length;

  const precisionAtK = topK.length ? hits / topK.length : 0;
  const recallAtK = relevantSet.size ? hits / relevantSet.size : 0;
  const f1 =
    precisionAtK + recallAtK > 0
      ? (2 * precisionAtK * recallAtK) / (precisionAtK + recallAtK)
      : 0;

  let dcg = 0;
  let idcg = 0;
  for (let i = 0; i < topK.length; i++) {
    const rel = relevantSet.has(topK[i]) ? 1 : 0;
    dcg += rel / Math.log2(i + 2);
  }
  const idealHits = Math.min(k, relevantSet.size);
  for (let i = 0; i < idealHits; i++) {
    idcg += 1 / Math.log2(i + 2);
  }
  const ndcgAtK = idcg > 0 ? dcg / idcg : 0;

  return {
    modelVersion: MODEL_VERSION,
    k,
    precisionAtK: Number(precisionAtK.toFixed(4)),
    recallAtK: Number(recallAtK.toFixed(4)),
    f1Score: Number(f1.toFixed(4)),
    ndcgAtK: Number(ndcgAtK.toFixed(4)),
  };
}
