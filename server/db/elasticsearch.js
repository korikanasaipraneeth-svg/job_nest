import { Client } from '@elastic/elasticsearch';

const ELASTICSEARCH_URL = process.env.ELASTICSEARCH_URL || '';
const ELASTICSEARCH_API_KEY = process.env.ELASTICSEARCH_API_KEY || '';

let esClient = null;
let esReady = false;

export function getElasticsearchClient() {
  if (!ELASTICSEARCH_URL) return null;
  if (!esClient) {
    const options = {
      node: ELASTICSEARCH_URL,
      requestTimeout: 5000,
    };
    if (ELASTICSEARCH_API_KEY) {
      options.auth = { apiKey: ELASTICSEARCH_API_KEY };
    }
    esClient = new Client(options);
  }
  return esClient;
}

export async function initElasticsearch() {
  const client = getElasticsearchClient();
  if (!client) {
    return { connected: false, reason: 'ELASTICSEARCH_URL not set; using primary store search fallback.' };
  }
  try {
    await client.ping();
    esReady = true;
    const jobsExists = await client.indices.exists({ index: 'jobs' });
    if (!jobsExists) {
      await client.indices.create({
        index: 'jobs',
        mappings: {
          properties: {
            id: { type: 'keyword' },
            title: { type: 'text' },
            company: { type: 'text' },
            location: { type: 'text' },
            workMode: { type: 'keyword' },
            employmentType: { type: 'keyword' },
            industry: { type: 'keyword' },
            skills: { type: 'keyword' },
            description: { type: 'text' },
          },
        },
      });
    }
    return { connected: true };
  } catch (err) {
    esReady = false;
    return { connected: false, reason: err.message };
  }
}

export async function checkElasticsearchHealth() {
  const client = getElasticsearchClient();
  if (!client || !esReady) return { connected: false };
  try {
    await client.ping();
    return { connected: true };
  } catch {
    return { connected: false };
  }
}

export async function indexJobDocument(job) {
  const client = getElasticsearchClient();
  if (!client || !esReady || !job?.id) return false;
  try {
    await client.index({
      index: 'jobs',
      id: String(job.id),
      document: job,
      refresh: false,
    });
    return true;
  } catch {
    return false;
  }
}

export async function searchJobsElasticsearch(query, filters = {}) {
  const client = getElasticsearchClient();
  if (!client || !esReady) return null;
  try {
    const must = [];
    if (query) {
      must.push({
        multi_match: {
          query,
          fields: ['title^3', 'company^2', 'skills^2', 'location', 'description'],
          fuzziness: 'AUTO',
        },
      });
    }
    const filter = [];
    if (filters.workMode) filter.push({ term: { workMode: filters.workMode } });
    if (filters.employmentType) filter.push({ term: { employmentType: filters.employmentType } });
    if (filters.industry) filter.push({ term: { industry: filters.industry } });

    const result = await client.search({
      index: 'jobs',
      size: 100,
      query: {
        bool: {
          must: must.length ? must : [{ match_all: {} }],
          filter,
        },
      },
    });
    return result.hits.hits.map((h) => h._source);
  } catch {
    return null;
  }
}
