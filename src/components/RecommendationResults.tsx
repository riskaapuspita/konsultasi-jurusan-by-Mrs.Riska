import {useEffect, useState} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Copy,
  Edit3,
  FileDown,
  Printer,
  Save,
} from 'lucide-react';
import {
  COUNSELOR_NAME,
  COUNSELOR_ROLE,
  HOLLAND_MAP,
  MBTI_MAP,
  SUBJECT_LABEL_MAP,
  TKA_LABEL_MAP,
} from '../data/majors';
import type {ChanceCategory, ConsultationRecord} from '../types/consultation';
import {downloadStudentReportPdf} from '../utils/pdfReport';
import {CounselorAvatar} from './CounselorAvatar';
import {GoogleSignInButton} from './GoogleSignInButton';
import {ProbabilityRing} from './ProbabilityRing';

interface RecommendationResultsProps {
  record: ConsultationRecord | null;
  isGoogleConnected: boolean;
  isDriveBusy: boolean;
  driveFeedback: string | null;
  onSaveNotes: (recordId: string, notes: string) => void;
  onEditInput: () => void;
  onSavePdfToDrive: (record: ConsultationRecord) => void;
  onConnectGoogle: () => void;
}

function getChanceTextClass(category: ChanceCategory): string {
  switch (category) {
    case 'Peluang Tinggi':
      return 'text-purple-800';
    case 'Peluang Kompetitif':
      return 'text-pink-700';
    case 'Peluang Menengah':
      return 'text-amber-700';
    case 'Tantangan Tinggi':
      return 'text-rose-800';
  }
}

export function RecommendationResults({
  record,
  isGoogleConnected,
  isDriveBusy,
  driveFeedback,
  onSaveNotes,
  onEditInput,
  onSavePdfToDrive,
  onConnectGoogle,
}: RecommendationResultsProps) {
  const [notesDraft, setNotesDraft] = useState(record?.counselorNotes ?? '');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [pdfDownloadedName, setPdfDownloadedName] = useState<string | null>(null);
  const [expandedCardRank, setExpandedCardRank] = useState<number | null>(1);

  useEffect(() => {
    setNotesDraft(record?.counselorNotes ?? '');
    setExpandedCardRank(1);
    setPdfDownloadedName(null);
  }, [record?.id, record?.counselorNotes]);

  if (!record) {
    return (
      <div className="bg-white border border-pink-200/80 rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-lg font-bold text-purple-950">Belum Ada Hasil Analisis</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Silakan isi 3 nilai rapor tertinggi, mapel TKA, kode MBTI, dan kode Holland pada menu Konsultasi terlebih dahulu.
        </p>
        <button
          type="button"
          onClick={onEditInput}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 text-white text-sm font-semibold hover:from-purple-800 hover:to-pink-700 transition-all"
        >
          Mulai Konsultasi Baru
        </button>
      </div>
    );
  }

  const {input, raporAverage, recommendations} = record;
  const mbtiInfo = MBTI_MAP[input.mbti];
  const hollandLabel = `${input.hollandPrimary}-${input.hollandSecondary} (${HOLLAND_MAP[input.hollandPrimary].name} · ${HOLLAND_MAP[input.hollandSecondary].name})`;

  const currentRecordWithNotes: ConsultationRecord = {
    ...record,
    counselorNotes: notesDraft,
  };

  const handleSaveNotes = () => {
    onSaveNotes(record.id, notesDraft);
    setNoteSavedFeedback(true);
    setTimeout(() => setNoteSavedFeedback(false), 2000);
  };

  const handleDownloadPdf = () => {
    const filename = downloadStudentReportPdf(currentRecordWithNotes);
    setPdfDownloadedName(filename);
    setTimeout(() => setPdfDownloadedName(null), 3000);
  };

  const handleCopySummary = async () => {
    const lines = [
      `HASIL KONSULTASI JURUSAN SMA`,
      `Siswa: ${input.studentName} (${input.studentClass})`,
      `Guru BK Konsultan: ${COUNSELOR_NAME}`,
      `3 Rapor Tertinggi: ${input.topRapor.map((r) => `${SUBJECT_LABEL_MAP[r.subjectId]} (${r.score})`).join(', ')} | Rata-rata: ${raporAverage}`,
      `Mapel TKA: ${TKA_LABEL_MAP[input.tkaSubjects[0]]} & ${TKA_LABEL_MAP[input.tkaSubjects[1]]}`,
      `MBTI: ${input.mbti} (${mbtiInfo.nickname}) | Holland: ${hollandLabel}`,
      ``,
      `4 PILIHAN JURUSAN TERBAIK:`,
      ...recommendations.map(
        (rec) =>
          `${rec.rank}. ${rec.major.name} — Kecocokan ${rec.suitabilityScore}% · Peluang Kelulusan ${rec.admissionProbability}% (${rec.chanceCategory})`,
      ),
      ``,
      `Catatan Guru BK (${COUNSELOR_NAME}):`,
      notesDraft,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2200);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Student Profile Summary Header */}
      <section className="bg-gradient-to-br from-white via-pink-50/30 to-purple-50/40 border border-pink-200/80 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-pink-700">
              Laporan Rekomendasi 4 Jurusan · Konseling BK ({COUNSELOR_NAME})
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-purple-950 tracking-tight">
              {input.studentName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span>{input.studentClass}</span>
              <span aria-hidden="true">·</span>
              <span>
                Rata-rata Rapor <strong className="font-mono text-purple-900 tabular-nums">{raporAverage}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                MBTI <strong className="font-mono text-purple-900">{input.mbti}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Holland <strong className="font-mono text-pink-700">{input.hollandPrimary}-{input.hollandSecondary}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 hover:from-purple-800 hover:to-pink-700 text-white text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              Unduh PDF
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-purple-900 hover:bg-purple-950 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Cetak PDF
            </button>

            {isGoogleConnected ? (
              <button
                type="button"
                disabled={isDriveBusy}
                onClick={() => onSavePdfToDrive(currentRecordWithNotes)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-pink-300 bg-pink-50 hover:bg-pink-100 disabled:opacity-60 text-pink-800 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                {isDriveBusy ? 'Menyimpan...' : 'Simpan PDF ke Drive'}
              </button>
            ) : (
              <GoogleSignInButton
                onClick={onConnectGoogle}
                disabled={isDriveBusy}
                label="Sign in with Google"
              />
            )}

            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-purple-200 bg-white text-purple-900 text-xs font-semibold hover:bg-purple-50 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5 text-purple-700" aria-hidden="true" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-purple-700" aria-hidden="true" />
                  Salin
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onEditInput}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-pink-200 bg-white text-purple-900 text-xs font-semibold hover:bg-pink-50 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
              Ubah
            </button>
          </div>
        </div>

        {(pdfDownloadedName || driveFeedback) && (
          <div className="no-print text-xs font-medium text-purple-900 bg-purple-50/80 border border-purple-200 rounded-xl px-3.5 py-2">
            {pdfDownloadedName
              ? `Laporan PDF siswa berhasil diunduh: ${pdfDownloadedName}`
              : driveFeedback}
          </div>
        )}

        {/* Compact Data Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-pink-100 text-xs">
          <div>
            <span className="text-slate-500 block">3 Nilai Rapor Tertinggi</span>
            <span className="font-medium text-slate-800">
              {input.topRapor
                .map((r) => `${SUBJECT_LABEL_MAP[r.subjectId]} (${r.score})`)
                .join(' · ')}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Mapel Pilihan TKA</span>
            <span className="font-medium text-slate-800">
              {TKA_LABEL_MAP[input.tkaSubjects[0]]} · {TKA_LABEL_MAP[input.tkaSubjects[1]]}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Profil Kepribadian & Minat</span>
            <span className="font-medium text-slate-800">
              {input.mbti} ({mbtiInfo.nickname}) · {hollandLabel}
            </span>
          </div>
        </div>
      </section>

      {/* 4 Recommended Majors Grid */}
      <section aria-label="4 Pilihan Jurusan Rekomendasi" className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {recommendations.map((rec) => {
          const isExpanded = expandedCardRank === rec.rank;
          const isTopChoice = rec.rank === 1;
          return (
            <article
              key={rec.major.id}
              data-testid={`major-card-${rec.rank}`}
              className={`bg-white rounded-2xl p-5 flex flex-col justify-between space-y-4 border ${
                isTopChoice
                  ? 'border-pink-300 shadow-sm shadow-pink-100/80'
                  : 'border-purple-200/80'
              }`}
            >
              {/* Card Header */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <p className={`text-xs font-semibold ${isTopChoice ? 'text-pink-700' : 'text-purple-700'}`}>
                      Pilihan {rec.rank} · {rec.major.rumpun} · Keketatan {rec.major.competitiveness}
                    </p>
                    <h2 className="text-lg font-bold text-purple-950 leading-snug">
                      {rec.major.name}
                    </h2>
                  </div>

                  {/* Probability Gauge */}
                  <div className="flex flex-col items-center shrink-0">
                    <ProbabilityRing
                      value={rec.admissionProbability}
                      category={rec.chanceCategory}
                    />
                    <span
                      className={`text-[11px] font-semibold mt-1 whitespace-nowrap ${getChanceTextClass(rec.chanceCategory)}`}
                    >
                      {rec.chanceCategory}
                    </span>
                  </div>
                </div>

                {/* Primary Suitability vs Probability Numbers */}
                <div className="grid grid-cols-2 gap-3 py-3 border-y border-pink-100/80">
                  <div>
                    <span className="text-xs text-slate-500 block">Skor Kecocokan Profil</span>
                    <span className="font-mono text-xl font-bold text-purple-950 tabular-nums">
                      {rec.suitabilityScore}%
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Peluang Kelulusan</span>
                    <span className="font-mono text-xl font-bold text-pink-700 tabular-nums">
                      {rec.admissionProbability}%
                    </span>
                  </div>
                </div>

                {/* 4-Factor Breakdown Bars */}
                <div className="space-y-2">
                  {(
                    [
                      {label: 'Nilai Rapor SMA (35%)', val: rec.breakdown.raporFit, barClass: 'bg-purple-600'},
                      {label: 'Mapel TKA (25%)', val: rec.breakdown.tkaFit, barClass: 'bg-pink-500'},
                      {label: 'Tipe MBTI (20%)', val: rec.breakdown.mbtiFit, barClass: 'bg-violet-500'},
                      {label: 'Holland Karir (20%)', val: rec.breakdown.hollandFit, barClass: 'bg-fuchsia-500'},
                    ] as const
                  ).map((metric) => (
                    <div key={metric.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{metric.label}</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {metric.val}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-purple-50 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${metric.barClass} transition-all duration-300`}
                          style={{width: `${metric.val}%`}}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Match Reasons & Strategy Toggle (always visible in print PDF) */}
              <div className="pt-2 border-t border-pink-100/80 space-y-3">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedCardRank(isExpanded ? null : rec.rank)}
                  className="no-print w-full min-h-[44px] flex items-center justify-between text-xs font-semibold text-purple-900 hover:text-pink-700 transition-colors"
                >
                  <span>Alasan Kecocokan & Strategi Kelulusan</span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>

                <div
                  className={`space-y-3 text-xs text-slate-600 leading-relaxed ${
                    isExpanded ? 'block' : 'hidden print-only-block'
                  }`}
                >
                  <ul className="space-y-1.5 list-disc pl-4">
                    {rec.matchReasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                  <div className="pt-2 border-t border-purple-100 space-y-1.5">
                    <p className="text-slate-800">
                      <strong className="font-semibold text-purple-950">Strategi Konsultasi:</strong>{' '}
                      {rec.strategyTip}
                    </p>
                    <p className="text-slate-600">
                      <strong className="font-semibold text-purple-950">Prospek Karir:</strong>{' '}
                      {rec.major.careerProspects.join(' · ')}
                    </p>
                    <p className="text-slate-600">
                      <strong className="font-semibold text-purple-950">Jalur Masuk:</strong>{' '}
                      {rec.major.recommendedPathways.join(' · ')}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Guru BK Notes & Sign-Off */}
      <section className="bg-gradient-to-br from-pink-50/70 via-white to-purple-50/70 border border-pink-200/80 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <CounselorAvatar size="md" />
            <div>
              <p className="text-xs font-semibold text-pink-700">Catatan & Rekomendasi Guru BK</p>
              <h3 className="text-base font-bold text-purple-950">{COUNSELOR_NAME}</h3>
              <p className="text-xs text-slate-600">{COUNSELOR_ROLE}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveNotes}
            className="no-print min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 hover:from-purple-800 hover:to-pink-700 text-white text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {noteSavedFeedback ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                Catatan Tersimpan
              </>
            ) : (
              <>
                <Save className="w-4 h-4" aria-hidden="true" />
                Simpan Catatan BK
              </>
            )}
          </button>
        </div>

        <div>
          <label htmlFor="bk-counselor-notes" className="sr-only">
            Catatan Konsultasi Guru BK Riska Puspita, S.Pd
          </label>
          <textarea
            id="bk-counselor-notes"
            rows={3}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder="Tambahkan catatan hasil dialog konseling dengan siswa dan orang tua..."
            className="w-full p-3.5 rounded-xl border border-pink-200 bg-white text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-purple-600 transition-colors"
          />
        </div>
      </section>
    </div>
  );
}
