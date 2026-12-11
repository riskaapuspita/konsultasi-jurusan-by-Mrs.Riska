import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRaporAverage,
  classifyChance,
  generateTop4Recommendations,
  validateConsultationInput,
} from './recommendation';
import type {ConsultationInput} from '../types/consultation';

const healthStudent: ConsultationInput = {
  studentName: 'Alya Rahma',
  studentClass: 'XII MIPA 1',
  topRapor: [
    {subjectId: 'biologi', score: 95},
    {subjectId: 'kimia', score: 93},
    {subjectId: 'matematika', score: 91},
  ],
  tkaSubjects: ['tka_biologi', 'tka_kimia'],
  mbti: 'INFJ',
  hollandPrimary: 'I',
  hollandSecondary: 'S',
};

const techStudent: ConsultationInput = {
  studentName: 'Bima Pratama',
  studentClass: 'XII MIPA 3',
  topRapor: [
    {subjectId: 'matematika_lanjut', score: 96},
    {subjectId: 'informatika', score: 95},
    {subjectId: 'fisika', score: 90},
  ],
  tkaSubjects: ['tka_matematika_lanjut', 'tka_informatika'],
  mbti: 'INTP',
  hollandPrimary: 'I',
  hollandSecondary: 'R',
};

test('validateConsultationInput rejects empty name, duplicate subjects, duplicate TKA, and invalid scores', () => {
  const emptyName = validateConsultationInput({...healthStudent, studentName: '   '});
  assert.equal(emptyName.valid, false);
  assert.ok(emptyName.errors.studentName);

  const dupSubjects = validateConsultationInput({
    ...healthStudent,
    topRapor: [
      {subjectId: 'biologi', score: 90},
      {subjectId: 'biologi', score: 88},
      {subjectId: 'kimia', score: 85},
    ],
  });
  assert.equal(dupSubjects.valid, false);
  assert.ok(dupSubjects.errors.topRapor);

  const badScore = validateConsultationInput({
    ...healthStudent,
    topRapor: [
      {subjectId: 'biologi', score: 105},
      {subjectId: 'kimia', score: 88},
      {subjectId: 'matematika', score: 85},
    ],
  });
  assert.equal(badScore.valid, false);
  assert.ok(badScore.errors.topRapor);

  const dupTka = validateConsultationInput({
    ...healthStudent,
    tkaSubjects: ['tka_biologi', 'tka_biologi'],
  });
  assert.equal(dupTka.valid, false);
  assert.ok(dupTka.errors.tkaSubjects);

  const dupHolland = validateConsultationInput({
    ...healthStudent,
    hollandPrimary: 'I',
    hollandSecondary: 'I',
  });
  assert.equal(dupHolland.valid, false);
  assert.ok(dupHolland.errors.holland);

  const validCheck = validateConsultationInput(healthStudent);
  assert.equal(validCheck.valid, true);
});

test('calculateRaporAverage returns accurate 1-decimal average', () => {
  assert.equal(calculateRaporAverage(healthStudent), 93);
  assert.equal(
    calculateRaporAverage({
      ...healthStudent,
      topRapor: [
        {subjectId: 'biologi', score: 91},
        {subjectId: 'kimia', score: 90},
        {subjectId: 'matematika', score: 89},
      ],
    }),
    90,
  );
});

test('generateTop4Recommendations always returns exactly 4 distinct ranked majors in valid bounds', () => {
  const recs = generateTop4Recommendations(healthStudent);
  assert.equal(recs.length, 4);
  const ids = new Set(recs.map((r) => r.major.id));
  assert.equal(ids.size, 4);

  recs.forEach((rec, index) => {
    assert.equal(rec.rank, index + 1);
    assert.ok(rec.suitabilityScore >= 25 && rec.suitabilityScore <= 99);
    assert.ok(rec.admissionProbability >= 18 && rec.admissionProbability <= 95);
    assert.ok(rec.matchReasons.length >= 3);
    assert.ok(rec.strategyTip.length > 10);
  });
});

test('health/bio student gets health & life-science majors in top 4', () => {
  const recs = generateTop4Recommendations(healthStudent);
  const rumpuns = recs.map((r) => r.major.rumpun);
  const hasHealthOrLife = rumpuns.some((r) => r === 'Kesehatan' || r === 'Sains & Data');
  assert.equal(hasHealthOrLife, true);
  assert.ok(
    recs.some((r) =>
      ['kedokteran', 'farmasi', 'ilmu_gizi', 'kesehatan_masyarakat', 'bioteknologi'].includes(
        r.major.id,
      ),
    ),
  );
});

test('computing/math student gets IT & data majors in top 4', () => {
  const recs = generateTop4Recommendations(techStudent);
  assert.ok(
    recs.some((r) =>
      ['teknik_informatika', 'sains_data', 'statistika', 'sistem_informasi'].includes(r.major.id),
    ),
  );
});

test('higher rapor average increases admission probability for the same major', () => {
  const lowRapor = generateTop4Recommendations({
    ...techStudent,
    topRapor: [
      {subjectId: 'matematika_lanjut', score: 78},
      {subjectId: 'informatika', score: 79},
      {subjectId: 'fisika', score: 77},
    ],
  });
  const highRapor = generateTop4Recommendations(techStudent);

  const lowIt = lowRapor.find((r) => r.major.id === 'teknik_informatika') ?? lowRapor[0];
  const highIt = highRapor.find((r) => r.major.id === 'teknik_informatika') ?? highRapor[0];

  assert.ok(highIt.admissionProbability > lowIt.admissionProbability);
});

test('classifyChance maps probabilities to accurate Indonesian categories', () => {
  assert.equal(classifyChance(82), 'Peluang Tinggi');
  assert.equal(classifyChance(65), 'Peluang Kompetitif');
  assert.equal(classifyChance(48), 'Peluang Menengah');
  assert.equal(classifyChance(30), 'Tantangan Tinggi');
});
