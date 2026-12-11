import {COUNSELOR_NAME} from '../data/majors';
import type {ConsultationInput, ConsultationRecord} from '../types/consultation';
import {calculateRaporAverage, generateTop4Recommendations} from './recommendation';

const STORAGE_KEY = 'konsuljurusan_bk_records_v1';

export const DEMO_CONSULTATION_INPUT: ConsultationInput = {
  studentName: 'Nadia Putri Pratama',
  studentClass: 'XII MIPA 2',
  topRapor: [
    {subjectId: 'biologi', score: 94},
    {subjectId: 'kimia', score: 92},
    {subjectId: 'matematika', score: 90},
  ],
  tkaSubjects: ['tka_biologi', 'tka_kimia'],
  mbti: 'INFJ',
  hollandPrimary: 'I',
  hollandSecondary: 'S',
};

function createSeedRecords(): ConsultationRecord[] {
  const seedInputs: {
    id: string;
    createdAt: string;
    input: ConsultationInput;
    counselorNotes: string;
  }[] = [
    {
      id: 'seed-nadia-2026',
      createdAt: '2026-12-09T09:30:00.000Z',
      input: DEMO_CONSULTATION_INPUT,
      counselorNotes:
        'Siswa konsisten unggul di Biologi & Kimia dengan empati sosial tinggi (INFJ / I-S). Disarankan menargetkan Farmasi atau Pendidikan Dokter sebagai Pilihan 1 dan Ilmu Gizi / Bioteknologi sebagai strategi peluang tinggi.',
    },
    {
      id: 'seed-rizky-2026',
      createdAt: '2026-12-08T13:15:00.000Z',
      input: {
        studentName: 'Rizky Ramadhan',
        studentClass: 'XII IPS 1',
        topRapor: [
          {subjectId: 'ekonomi', score: 93},
          {subjectId: 'matematika', score: 91},
          {subjectId: 'sosiologi', score: 89},
        ],
        tkaSubjects: ['tka_ekonomi', 'tka_matematika_lanjut'],
        mbti: 'ENTJ',
        hollandPrimary: 'E',
        hollandSecondary: 'C',
      },
      counselorNotes:
        'Karakter kepemimpinan tegas (ENTJ) dan nilai Ekonomi-Matematika sangat baik. Cocok mengambil Manajemen Bisnis atau Akuntansi dengan Ekonomi Pembangunan sebagai opsi strategis.',
    },
  ];

  return seedInputs.map((seed) => ({
    id: seed.id,
    createdAt: seed.createdAt,
    counselorName: COUNSELOR_NAME,
    input: seed.input,
    raporAverage: calculateRaporAverage(seed.input),
    recommendations: generateTop4Recommendations(seed.input),
    counselorNotes: seed.counselorNotes,
  }));
}

export function loadConsultationRecords(): ConsultationRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedRecords();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedRecords();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as ConsultationRecord[];
    if (!Array.isArray(parsed)) {
      return createSeedRecords();
    }
    return parsed;
  } catch {
    return createSeedRecords();
  }
}

export function saveConsultationRecords(records: ConsultationRecord[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createConsultationRecord(
  input: ConsultationInput,
  counselorNotes = '',
): ConsultationRecord {
  const recommendations = generateTop4Recommendations(input);
  const topMajor = recommendations[0];
  const defaultNote =
    counselorNotes.trim() ||
    `Konsultasi bersama ${COUNSELOR_NAME}. Profil menunjukkan kecocokan terkuat pada ${topMajor.major.name} (${topMajor.suitabilityScore}% cocok, peluang kelulusan ${topMajor.admissionProbability}%).`;

  return {
    id: `konsul-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    counselorName: COUNSELOR_NAME,
    input,
    raporAverage: calculateRaporAverage(input),
    recommendations,
    counselorNotes: defaultNote,
  };
}
