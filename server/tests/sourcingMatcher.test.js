import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCandidateSearchText,
  computeJdMatch,
  getCandidateTimestamps,
  maskEmail,
  maskPhone,
  matchesBooleanQuery,
} from '../utils/sourcingMatcher.js';

test('Boolean search: AND, implicit AND, OR, NOT, quotes, case-insensitivity', () => {
  const text = 'Senior Full Stack Developer with React, Node.js and PostgreSQL';
  assert.equal(matchesBooleanQuery(text, ''), true);
  assert.equal(matchesBooleanQuery(text, 'React AND Node'), true);
  assert.equal(matchesBooleanQuery(text, 'React Python'), false);
  assert.equal(matchesBooleanQuery(text, 'Java OR React'), true);
  assert.equal(matchesBooleanQuery(text, 'React NOT Intern'), true);
  assert.equal(matchesBooleanQuery('React Intern', 'React NOT Intern'), false);
  assert.equal(matchesBooleanQuery(text, '"full stack" AND postgresql'), true);
  assert.equal(matchesBooleanQuery(text, 'NOT Intern'), true);
  assert.equal(matchesBooleanQuery('Frontend Intern', 'NOT Intern'), false);
  assert.equal(matchesBooleanQuery(text, 'React NOT'), true);
});

test('JD matcher: extracts skills, locations, and computes bounded match score', () => {
  const candidate = {
    fullName: 'Asha Rao',
    currentDesignation: 'Senior Frontend Engineer',
    location: 'Bengaluru, India',
    skills: ['React', 'Node.js', 'PostgreSQL'],
  };
  const result = computeJdMatch(
    candidate,
    'Looking for a React and Node.js engineer in Bengaluru with PostgreSQL and Docker experience.'
  );
  assert.ok(result.score >= 15 && result.score <= 99);
  assert.ok(result.matchedSkills.includes('react'));
  assert.ok(result.matchedSkills.includes('postgresql'));
  assert.ok(result.missingSkills.includes('docker'));
  assert.ok(result.extractedLocations.includes('bengaluru'));
});

test('JD matcher: returns null score for empty JD', () => {
  const result = computeJdMatch({ fullName: 'Asha' }, '');
  assert.equal(result.score, null);
});

test('Timestamps & dormant flag: marks >1 year inactive without deleting', () => {
  const old = getCandidateTimestamps({ createdAt: '2024-01-01T00:00:00.000Z' });
  assert.equal(old.isDormant, true);

  const recent = getCandidateTimestamps({ createdAt: new Date().toISOString() });
  assert.equal(recent.isDormant, false);
});

test('Contact masking: hides email local-part and phone prefix safely', () => {
  assert.equal(maskEmail('john.doe@gmail.com'), 'jo******@gmail.com');
  assert.equal(maskEmail('a@b.com'), 'a**@b.com');
  assert.equal(maskEmail(''), 'Hidden');
  assert.equal(maskPhone('9876543210'), '******3210');
  assert.equal(maskPhone('1234'), '****');
  assert.equal(maskPhone(''), 'Hidden');
});

test('Search text builder: flattens candidate fields and skills', () => {
  const text = buildCandidateSearchText({
    fullName: 'Vikram Nair',
    skills: ['TypeScript', 'AWS'],
    location: 'Pune',
  });
  assert.ok(text.includes('vikram nair'));
  assert.ok(text.includes('typescript'));
  assert.ok(text.includes('aws'));
  assert.ok(text.includes('pune'));
});
