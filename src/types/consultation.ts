export type SubjectId =
  | 'matematika'
  | 'matematika_lanjut'
  | 'fisika'
  | 'kimia'
  | 'biologi'
  | 'ekonomi'
  | 'geografi'
  | 'sosiologi'
  | 'sejarah'
  | 'bahasa_indonesia'
  | 'bahasa_inggris'
  | 'informatika'
  | 'antropologi'
  | 'seni_budaya';

export type TkaSubjectId =
  | 'tka_matematika_lanjut'
  | 'tka_fisika'
  | 'tka_kimia'
  | 'tka_biologi'
  | 'tka_ekonomi'
  | 'tka_sosiologi'
  | 'tka_geografi'
  | 'tka_sejarah'
  | 'tka_informatika'
  | 'tka_bahasa_inggris'
  | 'tka_bahasa_indonesia'
  | 'tka_antropologi';

export type MbtiCode =
  | 'INTJ'
  | 'INTP'
  | 'ENTJ'
  | 'ENTP'
  | 'INFJ'
  | 'INFP'
  | 'ENFJ'
  | 'ENFP'
  | 'ISTJ'
  | 'ISFJ'
  | 'ESTJ'
  | 'ESFJ'
  | 'ISTP'
  | 'ISFP'
  | 'ESTP'
  | 'ESFP';

export type HollandCode = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

export type RumpunIlmu =
  | 'Kesehatan'
  | 'Teknik & Komputasi'
  | 'Sains & Data'
  | 'Ekonomi & Bisnis'
  | 'Sosial, Hukum & Humaniora'
  | 'Seni & Desain'
  | 'Pendidikan';

export type CompetitivenessTier =
  | 'Sangat Ketat'
  | 'Ketat'
  | 'Sedang'
  | 'Kompetitif Terbuka';

export type ChanceCategory =
  | 'Peluang Tinggi'
  | 'Peluang Kompetitif'
  | 'Peluang Menengah'
  | 'Tantangan Tinggi';

export interface RaporEntry {
  subjectId: SubjectId;
  score: number;
}

export interface ConsultationInput {
  studentName: string;
  studentClass: string;
  topRapor: [RaporEntry, RaporEntry, RaporEntry];
  tkaSubjects: [TkaSubjectId, TkaSubjectId];
  mbti: MbtiCode;
  hollandPrimary: HollandCode;
  hollandSecondary: HollandCode;
}

export interface MajorDefinition {
  id: string;
  name: string;
  rumpun: RumpunIlmu;
  keySubjects: [SubjectId, SubjectId, SubjectId];
  recommendedTka: [TkaSubjectId, TkaSubjectId];
  secondaryTka?: TkaSubjectId[];
  mbtiIdeal: MbtiCode[];
  preferredTraits: {
    energy?: 'E' | 'I';
    perception?: 'S' | 'N';
    judgment?: 'T' | 'F';
    lifestyle?: 'J' | 'P';
  };
  hollandFit: [HollandCode, HollandCode, ...HollandCode[]];
  passingThreshold: number;
  selectivityIndex: number; // 0.35 (terbuka) to 0.92 (sangat ketat)
  competitiveness: CompetitivenessTier;
  careerProspects: [string, string, string];
  recommendedPathways: string[];
  summaryNote: string;
}

export interface ScoreBreakdown {
  raporFit: number; // 0-100
  tkaFit: number; // 0-100
  mbtiFit: number; // 0-100
  hollandFit: number; // 0-100
}

export interface MajorRecommendation {
  rank: number;
  major: MajorDefinition;
  suitabilityScore: number; // 0-99
  admissionProbability: number; // 18-95
  compositeScore: number;
  chanceCategory: ChanceCategory;
  breakdown: ScoreBreakdown;
  matchReasons: string[];
  strategyTip: string;
}

export interface ConsultationRecord {
  id: string;
  createdAt: string;
  counselorName: string;
  input: ConsultationInput;
  raporAverage: number;
  recommendations: MajorRecommendation[];
  counselorNotes: string;
}
