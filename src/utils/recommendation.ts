import {
  HOLLAND_MAP,
  MAJORS_DATABASE,
  MBTI_MAP,
  SUBJECT_LABEL_MAP,
  TKA_LABEL_MAP,
  TKA_SUBJECTS,
} from '../data/majors';
import type {
  ChanceCategory,
  ConsultationInput,
  MajorDefinition,
  MajorRecommendation,
  ScoreBreakdown,
  SubjectId,
} from '../types/consultation';

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<'studentName' | 'topRapor' | 'tkaSubjects' | 'holland' | 'general', string>>;
}

const SUBJECT_AFFINITY: Partial<Record<SubjectId, SubjectId[]>> = {
  matematika: ['matematika_lanjut', 'fisika', 'ekonomi', 'informatika'],
  matematika_lanjut: ['matematika', 'fisika', 'informatika'],
  fisika: ['matematika_lanjut', 'matematika', 'kimia', 'informatika'],
  kimia: ['biologi', 'fisika', 'matematika'],
  biologi: ['kimia', 'geografi', 'sosiologi'],
  informatika: ['matematika_lanjut', 'matematika', 'fisika', 'seni_budaya'],
  ekonomi: ['matematika', 'sosiologi', 'geografi'],
  sosiologi: ['antropologi', 'sejarah', 'ekonomi', 'bahasa_indonesia'],
  geografi: ['biologi', 'sosiologi', 'ekonomi', 'sejarah'],
  sejarah: ['sosiologi', 'antropologi', 'geografi', 'bahasa_indonesia'],
  antropologi: ['sosiologi', 'sejarah', 'bahasa_indonesia'],
  bahasa_indonesia: ['bahasa_inggris', 'sosiologi', 'sejarah'],
  bahasa_inggris: ['bahasa_indonesia', 'sejarah', 'antropologi'],
  seni_budaya: ['informatika', 'antropologi', 'bahasa_indonesia'],
};

const TKA_LINKED_MAP = TKA_SUBJECTS.reduce(
  (acc, item) => {
    acc[item.id] = item.linkedSubject;
    return acc;
  },
  {} as Record<string, SubjectId>,
);

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function validateConsultationInput(input: ConsultationInput): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  if (!input.studentName.trim()) {
    errors.studentName = 'Nama lengkap siswa wajib diisi.';
  }

  const subjectSet = new Set<SubjectId>();
  for (let i = 0; i < input.topRapor.length; i++) {
    const entry = input.topRapor[i];
    if (Number.isNaN(entry.score) || entry.score < 0 || entry.score > 100) {
      errors.topRapor = `Nilai rapor ke-${i + 1} harus berada di antara 0 sampai 100.`;
      break;
    }
    if (subjectSet.has(entry.subjectId)) {
      errors.topRapor = 'Ketiga mata pelajaran rapor tertinggi harus berbeda satu sama lain.';
      break;
    }
    subjectSet.add(entry.subjectId);
  }

  if (input.tkaSubjects[0] === input.tkaSubjects[1]) {
    errors.tkaSubjects = 'Pilih 2 mata pelajaran TKA yang berbeda.';
  }

  if (input.hollandPrimary === input.hollandSecondary) {
    errors.holland = 'Kode Holland utama dan sekunder harus berbeda.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calculateRaporAverage(input: ConsultationInput): number {
  const sum = input.topRapor.reduce((acc, item) => acc + item.score, 0);
  return Math.round((sum / input.topRapor.length) * 10) / 10;
}

function computeRaporFit(input: ConsultationInput, major: MajorDefinition): number {
  // Rank weights for the student's 3 highest subjects (sorted by score desc)
  const sortedRapor = [...input.topRapor].sort((a, b) => b.score - a.score);
  const slotWeights = [1.0, 0.85, 0.72];
  let alignmentPoints = 0;
  let weightedScoreSum = 0;
  let weightTotal = 0;

  sortedRapor.forEach((entry, idx) => {
    const w = slotWeights[idx] ?? 0.7;
    weightTotal += w;
    weightedScoreSum += entry.score * w;

    const exactIdx = major.keySubjects.indexOf(entry.subjectId);
    if (exactIdx === 0) {
      alignmentPoints += 1.0 * w;
    } else if (exactIdx === 1) {
      alignmentPoints += 0.88 * w;
    } else if (exactIdx === 2) {
      alignmentPoints += 0.76 * w;
    } else {
      const related = SUBJECT_AFFINITY[entry.subjectId] ?? [];
      const hasRelated = major.keySubjects.some((ks) => related.includes(ks));
      alignmentPoints += (hasRelated ? 0.48 : 0.16) * w;
    }
  });

  const avgWeightedScore = weightedScoreSum / weightTotal; // 0-100
  const subjectMatchRatio = alignmentPoints / weightTotal; // ~0.16 to 1.0

  // Combine subject relevance (65%) and academic grade strength (35%)
  const gradeStrength = clamp(((avgWeightedScore - 65) / 35) * 100, 15, 100);
  const alignmentScore = clamp(subjectMatchRatio * 100, 18, 100);

  return Math.round(alignmentScore * 0.65 + gradeStrength * 0.35);
}

function computeTkaFit(input: ConsultationInput, major: MajorDefinition): number {
  const chosen = input.tkaSubjects;
  let score = 26;

  const primaryMatches = chosen.filter((t) => major.recommendedTka.includes(t)).length;
  const secondaryMatches = chosen.filter((t) => major.secondaryTka?.includes(t)).length;

  if (primaryMatches === 2) {
    score = 98;
  } else if (primaryMatches === 1 && secondaryMatches >= 1) {
    score = 86;
  } else if (primaryMatches === 1) {
    score = 74;
  } else if (secondaryMatches === 2) {
    score = 68;
  } else if (secondaryMatches === 1) {
    score = 54;
  } else {
    // Check adjacent subject affinity via linkedSubject
    const linkedChosen = chosen.map((t) => TKA_LINKED_MAP[t]);
    const affinityHits = linkedChosen.filter((subj) => {
      const rel = SUBJECT_AFFINITY[subj] ?? [];
      return major.keySubjects.some((ks) => ks === subj || rel.includes(ks));
    }).length;
    score = affinityHits >= 2 ? 48 : affinityHits === 1 ? 38 : 26;
  }

  return clamp(Math.round(score), 20, 100);
}

function computeMbtiFit(input: ConsultationInput, major: MajorDefinition): number {
  const mbti = input.mbti;
  let score = 46;

  const idealIndex = major.mbtiIdeal.indexOf(mbti);
  if (idealIndex === 0) {
    score = 97;
  } else if (idealIndex === 1) {
    score = 92;
  } else if (idealIndex >= 2) {
    score = 86;
  } else {
    // Compare 4-letter traits with preferredTraits and top ideal MBTI
    const [e, n, t, j] = mbti.split('');
    const pref = major.preferredTraits;
    let traitHits = 0;
    let traitChecks = 0;

    if (pref.energy) {
      traitChecks++;
      if (e === pref.energy) traitHits++;
    }
    if (pref.perception) {
      traitChecks++;
      if (n === pref.perception) traitHits++;
    }
    if (pref.judgment) {
      traitChecks++;
      if (t === pref.judgment) traitHits++;
    }
    if (pref.lifestyle) {
      traitChecks++;
      if (j === pref.lifestyle) traitHits++;
    }

    // Also measure letter overlap with primary ideal MBTI
    const topIdeal = major.mbtiIdeal[0] ?? 'INTJ';
    let overlap = 0;
    for (let i = 0; i < 4; i++) {
      if (mbti[i] === topIdeal[i]) overlap++;
    }

    const prefRatio = traitChecks > 0 ? traitHits / traitChecks : overlap / 4;
    const overlapScore = (overlap / 4) * 32;
    score = 38 + prefRatio * 28 + overlapScore * 0.6;
  }

  return clamp(Math.round(score), 30, 98);
}

function computeHollandFit(input: ConsultationInput, major: MajorDefinition): number {
  const primary = input.hollandPrimary;
  const secondary = input.hollandSecondary;
  const [m1, m2, m3] = major.hollandFit;

  let score = 32;

  if (primary === m1 && secondary === m2) {
    score = 98;
  } else if (primary === m2 && secondary === m1) {
    score = 90;
  } else if (primary === m1 && secondary === m3) {
    score = 88;
  } else if (primary === m1) {
    score = 78;
  } else if (primary === m2 && secondary === m3) {
    score = 80;
  } else if (primary === m2) {
    score = 70;
  } else if (primary === m3) {
    score = 62;
  } else if (secondary === m1 || secondary === m2) {
    score = 54;
  } else if (secondary === m3) {
    score = 45;
  }

  return clamp(Math.round(score), 28, 98);
}

function computeAdmissionProbability(
  raporAverage: number,
  breakdown: ScoreBreakdown,
  suitabilityScore: number,
  major: MajorDefinition,
): number {
  // Difference between student's top-3 rapor average and the major's benchmark threshold
  const scoreMargin = raporAverage - major.passingThreshold;

  // Logistic base from rapor average vs threshold (at margin = 0, base ~ 60%)
  const logistic = 1 / (1 + Math.exp(-scoreMargin * 0.28));
  let baseProb = 24 + logistic * 64; // range ~ 24 to 88

  // TKA alignment strongly influences SNBT/TKA passing probability
  const tkaAdjustment = ((breakdown.tkaFit - 65) / 35) * 9;
  // Rapor subject relevance influences SNBP eligibility
  const raporSubjectAdjustment = ((breakdown.raporFit - 65) / 35) * 6;
  // Selectivity penalty for ultra-competitive majors (e.g. Kedokteran, IT)
  const selectivityPenalty = (major.selectivityIndex - 0.62) * 14;
  // Minor boost from personality-interest fit (persistence & interview/portfolio readiness)
  const fitAdjustment = ((suitabilityScore - 70) / 30) * 3;

  const rawProbability =
    baseProb + tkaAdjustment + raporSubjectAdjustment - selectivityPenalty + fitAdjustment;

  return clamp(Math.round(rawProbability), 18, 95);
}

export function classifyChance(probability: number): ChanceCategory {
  if (probability >= 75) return 'Peluang Tinggi';
  if (probability >= 58) return 'Peluang Kompetitif';
  if (probability >= 42) return 'Peluang Menengah';
  return 'Tantangan Tinggi';
}

function buildMatchReasons(
  input: ConsultationInput,
  major: MajorDefinition,
  breakdown: ScoreBreakdown,
): string[] {
  const reasons: string[] = [];

  const matchedRapor = input.topRapor
    .filter((r) => major.keySubjects.includes(r.subjectId))
    .map((r) => `${SUBJECT_LABEL_MAP[r.subjectId]} (${r.score})`);

  if (matchedRapor.length > 0) {
    reasons.push(`Nilai rapor unggul pada ${matchedRapor.join(' & ')} selaras langsung dengan mata kuliah inti.`);
  } else {
    const topSubj = [...input.topRapor].sort((a, b) => b.score - a.score)[0];
    reasons.push(
      `Kekuatan akademik pada ${SUBJECT_LABEL_MAP[topSubj.subjectId]} (${topSubj.score}) memberi pondasi analitis lintas rumpun.`,
    );
  }

  const matchedTka = input.tkaSubjects
    .filter((t) => major.recommendedTka.includes(t) || major.secondaryTka?.includes(t))
    .map((t) => TKA_LABEL_MAP[t]);

  if (matchedTka.length === 2) {
    reasons.push(`Kedua mapel TKA pilihan (${matchedTka.join(' & ')}) tepat sasaran untuk seleksi masuk.`);
  } else if (matchedTka.length === 1) {
    reasons.push(`Mapel TKA ${matchedTka[0]} mendukung prasyarat seleksi akademik jurusan ini.`);
  } else {
    reasons.push(`Perlu penekanan skor pada mapel TKA pendukung (${major.recommendedTka.map((t) => TKA_LABEL_MAP[t]).join(' / ')}).`);
  }

  const mbtiInfo = MBTI_MAP[input.mbti];
  const hollandPrimaryInfo = HOLLAND_MAP[input.hollandPrimary];
  const hollandSecondaryInfo = HOLLAND_MAP[input.hollandSecondary];

  if (breakdown.mbtiFit >= 80 || breakdown.hollandFit >= 78) {
    reasons.push(
      `Tipe ${input.mbti} (${mbtiInfo.nickname}) dan kode karir ${input.hollandPrimary}-${input.hollandSecondary} (${hollandPrimaryInfo.name} · ${hollandSecondaryInfo.name}) selaras dengan karakter studi ini.`,
    );
  } else {
    reasons.push(
      `Profil ${input.mbti} dan minat ${hollandPrimaryInfo.name} dapat berkembang pada jalur peminatan di jurusan ini.`,
    );
  }

  return reasons;
}

function buildStrategyTip(
  probability: number,
  major: MajorDefinition,
  raporAverage: number,
): string {
  if (probability >= 75) {
    return `Prioritas kuat jalur SNBP maupun SNBT (${major.competitiveness}). Pertahankan rata-rata rapor ${raporAverage} dan targetkan PTN pilihan utama.`;
  }
  if (probability >= 58) {
    return `Kompetitif optimal: tempatkan sebagai Pilihan 1 SNBT/SNBP, didampingi pilihan cadangan berdaya tampung lebih luas.`;
  }
  if (probability >= 42) {
    return `Tingkat keketatan ${major.competitiveness}. Maksimalkan latihan soal TKA ${major.recommendedTka.map((t) => TKA_LABEL_MAP[t]).join(' & ')} serta siapkan jalur Mandiri.`;
  }
  return `Persaingan sangat ketat (ambang rapor acuan ${major.passingThreshold}). Jadikan pilihan aspirasi dan padukan dengan jurusan serumpun berpeluang lebih tinggi.`;
}

export function generateTop4Recommendations(input: ConsultationInput): MajorRecommendation[] {
  const raporAverage = calculateRaporAverage(input);

  const scored = MAJORS_DATABASE.map((major) => {
    const raporFit = computeRaporFit(input, major);
    const tkaFit = computeTkaFit(input, major);
    const mbtiFit = computeMbtiFit(input, major);
    const hollandFit = computeHollandFit(input, major);

    const breakdown: ScoreBreakdown = {
      raporFit,
      tkaFit,
      mbtiFit,
      hollandFit,
    };

    const suitabilityScore = clamp(
      Math.round(raporFit * 0.35 + tkaFit * 0.25 + mbtiFit * 0.2 + hollandFit * 0.2),
      25,
      99,
    );

    const admissionProbability = computeAdmissionProbability(
      raporAverage,
      breakdown,
      suitabilityScore,
      major,
    );

    // Composite prioritizes highest suitability paired with highest realistic probability
    const compositeScore = Math.round((suitabilityScore * 0.62 + admissionProbability * 0.38) * 10) / 10;

    return {
      major,
      suitabilityScore,
      admissionProbability,
      compositeScore,
      chanceCategory: classifyChance(admissionProbability),
      breakdown,
      matchReasons: buildMatchReasons(input, major, breakdown),
      strategyTip: buildStrategyTip(admissionProbability, major, raporAverage),
    };
  });

  scored.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) {
      return b.compositeScore - a.compositeScore;
    }
    return b.suitabilityScore - a.suitabilityScore;
  });

  return scored.slice(0, 4).map((item, idx) => ({
    rank: idx + 1,
    ...item,
  }));
}
