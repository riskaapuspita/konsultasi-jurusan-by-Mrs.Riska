import {useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  RotateCcw,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  COUNSELOR_NAME,
  COUNSELOR_ROLE,
  HOLLAND_CODES,
  HOLLAND_MAP,
  MBTI_MAP,
  MBTI_TYPES,
  SMA_SUBJECTS,
  SUBJECT_LABEL_MAP,
  TKA_LABEL_MAP,
  TKA_PRESET_PACKS,
  TKA_SUBJECTS,
} from '../data/majors';
import type {
  ConsultationInput,
  HollandCode,
  MbtiCode,
  SubjectId,
  TkaSubjectId,
} from '../types/consultation';
import {
  calculateRaporAverage,
  validateConsultationInput,
  type ValidationResult,
} from '../utils/recommendation';
import {DEMO_CONSULTATION_INPUT} from '../utils/storage';
import {CounselorAvatar} from './CounselorAvatar';

interface ConsultationFormProps {
  initialInput: ConsultationInput;
  onSubmit: (input: ConsultationInput) => void;
}

const MBTI_GROUPS: ('Analis' | 'Diplomat' | 'Penjaga' | 'Penjelajah')[] = [
  'Analis',
  'Diplomat',
  'Penjaga',
  'Penjelajah',
];

const EMPTY_INPUT: ConsultationInput = {
  studentName: '',
  studentClass: 'XII MIPA 1',
  topRapor: [
    {subjectId: 'matematika', score: 90},
    {subjectId: 'biologi', score: 88},
    {subjectId: 'bahasa_inggris', score: 87},
  ],
  tkaSubjects: ['tka_matematika_lanjut', 'tka_biologi'],
  mbti: 'INFJ',
  hollandPrimary: 'I',
  hollandSecondary: 'S',
};

export function ConsultationForm({initialInput, onSubmit}: ConsultationFormProps) {
  const [form, setForm] = useState<ConsultationInput>(initialInput);
  const [mbtiGroupFilter, setMbtiGroupFilter] = useState<
    'Analis' | 'Diplomat' | 'Penjaga' | 'Penjelajah'
  >(MBTI_MAP[initialInput.mbti]?.group ?? 'Diplomat');
  const [mbtiMode, setMbtiMode] = useState<'grid' | 'builder'>('grid');
  const [validation, setValidation] = useState<ValidationResult>({valid: true, errors: {}});

  const raporAverage = calculateRaporAverage(form);

  const updateRaporEntry = (index: 0 | 1 | 2, patch: Partial<{subjectId: SubjectId; score: number}>) => {
    setForm((prev) => {
      const next: ConsultationInput['topRapor'] = [...prev.topRapor] as ConsultationInput['topRapor'];
      next[index] = {...next[index], ...patch};
      return {...prev, topRapor: next};
    });
    if (validation.errors.topRapor) {
      setValidation((v) => ({...v, errors: {...v.errors, topRapor: undefined}}));
    }
  };

  const updateTkaSlot = (slot: 0 | 1, subjectId: TkaSubjectId) => {
    setForm((prev) => {
      const next: [TkaSubjectId, TkaSubjectId] = [...prev.tkaSubjects] as [TkaSubjectId, TkaSubjectId];
      next[slot] = subjectId;
      return {...prev, tkaSubjects: next};
    });
    if (validation.errors.tkaSubjects) {
      setValidation((v) => ({...v, errors: {...v.errors, tkaSubjects: undefined}}));
    }
  };

  const handleMbtiLetterChange = (pos: 0 | 1 | 2 | 3, char: string) => {
    const chars = form.mbti.split('');
    chars[pos] = char;
    const nextCode = chars.join('') as MbtiCode;
    setForm((prev) => ({...prev, mbti: nextCode}));
    setMbtiGroupFilter(MBTI_MAP[nextCode].group);
  };

  const handleLoadDemo = () => {
    setForm(DEMO_CONSULTATION_INPUT);
    setMbtiGroupFilter(MBTI_MAP[DEMO_CONSULTATION_INPUT.mbti].group);
    setValidation({valid: true, errors: {}});
  };

  const handleReset = () => {
    setForm(EMPTY_INPUT);
    setMbtiGroupFilter(MBTI_MAP[EMPTY_INPUT.mbti].group);
    setValidation({valid: true, errors: {}});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateConsultationInput(form);
    setValidation(result);
    if (!result.valid) {
      return;
    }
    onSubmit({
      ...form,
      studentName: form.studentName.trim(),
      studentClass: form.studentClass.trim() || 'XII SMA',
    });
  };

  const selectedMbtiInfo = MBTI_MAP[form.mbti];
  const primaryHollandInfo = HOLLAND_MAP[form.hollandPrimary];
  const secondaryHollandInfo = HOLLAND_MAP[form.hollandSecondary];

  return (
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Form Column */}
      <div className="lg:col-span-8 space-y-5">
        {/* Compact Mobile Counselor Strip */}
        <div className="lg:hidden bg-gradient-to-r from-pink-50 via-white to-purple-50 border border-pink-200/80 rounded-2xl px-4 py-3 flex items-center gap-3">
          <CounselorAvatar size="sm" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-pink-700">Konselor Pengampu BK</p>
            <p className="text-sm font-bold text-purple-950 truncate">{COUNSELOR_NAME}</p>
          </div>
        </div>

        {/* Quick Actions Strip */}
        <div className="bg-white border border-purple-200/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-purple-950 tracking-tight">
              Konsultasi Pemilihan Jurusan
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Lengkapi 4 data utama siswa untuk memetakan 4 jurusan paling cocok beserta peluang kelulusan.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-pink-200 bg-pink-50 text-pink-800 text-xs font-semibold hover:bg-pink-100 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
              Isi Contoh
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset formulir konsultasi"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-purple-200 bg-purple-50/50 text-purple-800 text-xs font-semibold hover:bg-purple-100/70 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        {/* Section 1: Identitas Siswa */}
        <section className="bg-white border border-pink-200/80 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-purple-950">01. Identitas Siswa Konseling</h2>
            <span className="text-xs font-medium text-pink-700">Wajib diisi</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="student-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Lengkap Siswa
              </label>
              <input
                id="student-name"
                type="text"
                value={form.studentName}
                onChange={(e) => {
                  setForm((prev) => ({...prev, studentName: e.target.value}));
                  if (validation.errors.studentName) {
                    setValidation((v) => ({...v, errors: {...v.errors, studentName: undefined}}));
                  }
                }}
                placeholder="Contoh: Alya Rahma Putri"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-pink-200/80 bg-pink-50/30 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white transition-colors"
              />
              {validation.errors.studentName && (
                <p role="alert" className="text-xs text-rose-700 font-medium mt-1.5">
                  {validation.errors.studentName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="student-class" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kelas / Fase
              </label>
              <input
                id="student-class"
                type="text"
                value={form.studentClass}
                onChange={(e) => setForm((prev) => ({...prev, studentClass: e.target.value}))}
                placeholder="XII MIPA 1"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-pink-200/80 bg-pink-50/30 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white transition-colors"
              />
            </div>
          </div>
        </section>

        {/* Section 2: 3 Nilai Data Rapot Tertinggi di SMA */}
        <section className="bg-white border border-purple-200/80 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-purple-950 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-700 shrink-0" aria-hidden="true" />
                <span>02. Nilai Rapor Tertinggi SMA (3 Mapel)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih 3 mata pelajaran unggulan dengan nilai rapor tertinggi (skala 0–100).
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[11px] text-purple-700 font-medium block whitespace-nowrap">Rata-rata</span>
              <span className="font-mono text-xl font-bold text-purple-700 tabular-nums">
                {raporAverage}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {([0, 1, 2] as const).map((idx) => {
              const entry = form.topRapor[idx];
              return (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-3 items-end pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div className="col-span-8 sm:col-span-9">
                    <label
                      htmlFor={`rapor-subject-${idx}`}
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Mapel Tertinggi ke-{idx + 1}
                    </label>
                    <select
                      id={`rapor-subject-${idx}`}
                      value={entry.subjectId}
                      onChange={(e) =>
                        updateRaporEntry(idx, {subjectId: e.target.value as SubjectId})
                      }
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-purple-200/80 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600"
                    >
                      {SMA_SUBJECTS.map((subj) => (
                        <option key={subj.id} value={subj.id}>
                          {subj.label} ({subj.group})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-4 sm:col-span-3">
                    <label
                      htmlFor={`rapor-score-${idx}`}
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Nilai (0–100)
                    </label>
                    <input
                      id={`rapor-score-${idx}`}
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={Number.isNaN(entry.score) ? '' : entry.score}
                      onChange={(e) => {
                        const val = e.target.value === '' ? NaN : Number(e.target.value);
                        updateRaporEntry(idx, {score: val});
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-purple-200/80 bg-purple-50/40 text-sm font-mono font-semibold text-purple-950 text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {validation.errors.topRapor && (
            <p role="alert" className="text-xs text-rose-700 font-medium">
              {validation.errors.topRapor}
            </p>
          )}
        </section>

        {/* Section 3: Pilihan Mata Pelajaran TKA */}
        <section className="bg-white border border-pink-200/80 rounded-2xl p-4 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-purple-950">
              03. Pilihan Mata Pelajaran TKA
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih paket cepat atau tentukan 2 mata pelajaran pilihan Tes Kemampuan Akademik (TKA) siswa.
            </p>
          </div>

          {/* Preset Quick Buttons */}
          <div>
            <span className="block text-xs font-semibold text-slate-600 mb-2">
              Paket Rumpun Cepat:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TKA_PRESET_PACKS.map((pack) => {
                const isActive =
                  form.tkaSubjects[0] === pack.pair[0] &&
                  form.tkaSubjects[1] === pack.pair[1];
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({...prev, tkaSubjects: pack.pair}));
                      setValidation((v) => ({
                        ...v,
                        errors: {...v.errors, tkaSubjects: undefined},
                      }));
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap truncate ${
                      isActive
                        ? 'bg-gradient-to-r from-purple-700 to-pink-600 border-purple-700 text-white'
                        : 'bg-pink-50/50 border-pink-200 text-purple-900 hover:bg-pink-100/70'
                    }`}
                  >
                    {pack.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tka-1" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mapel Pilihan TKA 1
              </label>
              <select
                id="tka-1"
                value={form.tkaSubjects[0]}
                onChange={(e) => updateTkaSlot(0, e.target.value as TkaSubjectId)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-pink-200/80 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600"
              >
                {TKA_SUBJECTS.map((tka) => (
                  <option key={tka.id} value={tka.id}>
                    {tka.label} · {tka.cluster}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tka-2" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mapel Pilihan TKA 2
              </label>
              <select
                id="tka-2"
                value={form.tkaSubjects[1]}
                onChange={(e) => updateTkaSlot(1, e.target.value as TkaSubjectId)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-pink-200/80 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600"
              >
                {TKA_SUBJECTS.map((tka) => (
                  <option key={tka.id} value={tka.id}>
                    {tka.label} · {tka.cluster}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {validation.errors.tkaSubjects && (
            <p role="alert" className="text-xs text-rose-700 font-medium">
              {validation.errors.tkaSubjects}
            </p>
          )}
        </section>

        {/* Section 4: Kode MBTI */}
        <section className="bg-white border border-purple-200/80 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-purple-950">04. Kode Kepribadian MBTI</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih langsung 16 kode MBTI atau susun 4 dimensi kepribadian siswa.
              </p>
            </div>
            <div className="flex items-center p-1 bg-purple-50 border border-purple-100 rounded-xl">
              <button
                type="button"
                onClick={() => setMbtiMode('grid')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  mbtiMode === 'grid'
                    ? 'bg-white text-purple-900 shadow-sm'
                    : 'text-slate-600 hover:text-purple-900'
                }`}
              >
                Pilih Kode
              </button>
              <button
                type="button"
                onClick={() => setMbtiMode('builder')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  mbtiMode === 'builder'
                    ? 'bg-white text-purple-900 shadow-sm'
                    : 'text-slate-600 hover:text-purple-900'
                }`}
              >
                Susun 4 Huruf
              </button>
            </div>
          </div>

          {mbtiMode === 'grid' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-pink-50/70 border border-pink-100 rounded-xl">
                {MBTI_GROUPS.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setMbtiGroupFilter(grp)}
                    className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      mbtiGroupFilter === grp
                        ? 'bg-white text-purple-900 shadow-sm'
                        : 'text-slate-600 hover:text-purple-900'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {MBTI_TYPES.filter((item) => item.group === mbtiGroupFilter).map((item) => {
                  const selected = form.mbti === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setForm((prev) => ({...prev, mbti: item.code}))}
                      className={`min-h-[68px] p-3 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-purple-700 border-purple-700 text-white'
                          : 'bg-white border-purple-200/80 text-slate-800 hover:border-pink-400 hover:bg-pink-50/40'
                      }`}
                    >
                      <div className="font-mono text-sm font-bold">{item.code}</div>
                      <div
                        className={`text-xs mt-0.5 truncate ${
                          selected ? 'text-purple-100' : 'text-slate-500'
                        }`}
                      >
                        {item.nickname}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  {pos: 0, label: 'Energi', opts: ['E', 'I'], names: ['Ekstrovert', 'Introvert']},
                  {pos: 1, label: 'Informasi', opts: ['S', 'N'], names: ['Sensing', 'Intuition']},
                  {pos: 2, label: 'Keputusan', opts: ['T', 'F'], names: ['Thinking', 'Feeling']},
                  {pos: 3, label: 'Gaya Kerja', opts: ['J', 'P'], names: ['Judging', 'Perceiving']},
                ] as const
              ).map((dim) => (
                <div key={dim.label} className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">{dim.label}</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {dim.opts.map((letter, lIdx) => {
                      const active = form.mbti[dim.pos] === letter;
                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => handleMbtiLetterChange(dim.pos, letter)}
                          aria-label={`${dim.label}: ${dim.names[lIdx]}`}
                          className={`min-h-[44px] px-2 py-2 rounded-xl border text-center transition-colors ${
                            active
                              ? 'bg-purple-700 border-purple-700 text-white'
                              : 'bg-pink-50/40 border-pink-200/70 text-slate-700 hover:bg-pink-100/60'
                          }`}
                        >
                          <span className="block font-mono text-sm font-bold">{letter}</span>
                          <span className={`block text-[10px] ${active ? 'text-purple-100' : 'text-slate-500'}`}>
                            {dim.names[lIdx]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-purple-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Terpilih:{' '}
              <strong className="font-mono text-purple-900">{form.mbti}</strong> ·{' '}
              {selectedMbtiInfo.nickname}
            </span>
            <span className="text-slate-500">{selectedMbtiInfo.strengths}</span>
          </div>
        </section>

        {/* Section 5: Kode Holland Karir (RIASEC) */}
        <section className="bg-white border border-pink-200/80 rounded-2xl p-4 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-purple-950 flex items-center gap-2">
              <Compass className="w-4 h-4 text-pink-600" aria-hidden="true" />
              05. Kode Holland Karir (RIASEC)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tentukan 1 minat karir utama dan 1 minat pendukung (kombinasi 2 kode RIASEC).
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Kode Holland Utama (Dominan)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HOLLAND_CODES.map((h) => {
                  const active = form.hollandPrimary === h.code;
                  return (
                    <button
                      key={`prim-${h.code}`}
                      type="button"
                      onClick={() => {
                        setForm((prev) => {
                          const nextSecondary: HollandCode =
                            prev.hollandSecondary === h.code
                              ? HOLLAND_CODES.find((x) => x.code !== h.code)?.code ?? 'I'
                              : prev.hollandSecondary;
                          return {
                            ...prev,
                            hollandPrimary: h.code,
                            hollandSecondary: nextSecondary,
                          };
                        });
                        setValidation((v) => ({...v, errors: {...v.errors, holland: undefined}}));
                      }}
                      className={`min-h-[52px] px-3 py-2.5 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-pink-600 border-pink-600 text-white'
                          : 'bg-white border-pink-200/80 text-slate-800 hover:border-pink-400 hover:bg-pink-50/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold">{h.code}</span>
                        <span className="text-xs font-semibold truncate">{h.name}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Kode Holland Sekunder (Pendukung)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HOLLAND_CODES.map((h) => {
                  const active = form.hollandSecondary === h.code;
                  const disabled = form.hollandPrimary === h.code;
                  return (
                    <button
                      key={`sec-${h.code}`}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setForm((prev) => ({...prev, hollandSecondary: h.code}));
                        setValidation((v) => ({...v, errors: {...v.errors, holland: undefined}}));
                      }}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors ${
                        disabled
                          ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
                          : active
                            ? 'bg-purple-800 border-purple-800 text-white'
                            : 'bg-white border-purple-200/80 text-slate-800 hover:border-purple-400 hover:bg-purple-50/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold">{h.code}</span>
                        <span className="text-xs font-semibold truncate">{h.name}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-pink-100 text-xs text-slate-600 space-y-1">
            <div>
              Kombinasi Karir:{' '}
              <strong className="font-mono text-purple-900">
                {form.hollandPrimary}-{form.hollandSecondary}
              </strong>{' '}
              ({primaryHollandInfo.name} · {secondaryHollandInfo.name})
            </div>
            <p className="text-slate-500">{primaryHollandInfo.description}</p>
          </div>

          {validation.errors.holland && (
            <p role="alert" className="text-xs text-rose-700 font-medium">
              {validation.errors.holland}
            </p>
          )}
        </section>

        {/* Mobile Submit CTA (Ergonomic bottom thumb zone) */}
        <div className="lg:hidden pt-1">
          <button
            type="submit"
            className="w-full min-h-[52px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-purple-700 to-pink-600 hover:from-purple-800 hover:to-pink-700 active:scale-[0.99] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-sm shadow-purple-200 transition-all"
          >
            Analisis 4 Pilihan Jurusan
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop Live Summary & Guru BK Column */}
      <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
        {/* Counselor Card */}
        <div className="bg-gradient-to-br from-pink-50/80 via-white to-purple-50/80 border border-pink-200/80 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-3.5">
            <CounselorAvatar size="md" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-pink-700">Konselor Pengampu</p>
              <h3 className="text-sm font-bold text-purple-950 truncate">{COUNSELOR_NAME}</h3>
              <p className="text-xs text-slate-600 truncate">{COUNSELOR_ROLE}</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-pink-100">
            Pemetaan mempertimbangkan keseimbangan antara <strong>kecocokan minat-bakat</strong> dan{' '}
            <strong>peluang kelulusan realistis</strong> agar siswa memiliki strategi pilihan PTN yang terukur.
          </p>
        </div>

        {/* Live Data Summary Card */}
        <div className="bg-white border border-purple-200/80 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-purple-950 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-purple-700" aria-hidden="true" />
              Ringkasan Input Sesi
            </h3>
            <span className="font-mono text-xs font-semibold text-pink-700 tabular-nums">
              Rata-rata {raporAverage}
            </span>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-3 py-1.5 border-b border-purple-100/70">
              <dt className="text-slate-500">Siswa</dt>
              <dd className="font-semibold text-slate-900 text-right truncate">
                {form.studentName.trim() || 'Belum diisi'} · {form.studentClass || 'XII'}
              </dd>
            </div>
            <div className="py-1.5 border-b border-purple-100/70">
              <dt className="text-slate-500 mb-1">3 Rapor Tertinggi</dt>
              <dd className="space-y-1">
                {form.topRapor.map((r, i) => (
                  <div key={i} className="flex justify-between text-slate-800">
                    <span className="truncate">{SUBJECT_LABEL_MAP[r.subjectId]}</span>
                    <span className="font-mono font-semibold text-purple-800 tabular-nums">{r.score}</span>
                  </div>
                ))}
              </dd>
            </div>
            <div className="py-1.5 border-b border-purple-100/70">
              <dt className="text-slate-500 mb-1">Mapel Pilihan TKA</dt>
              <dd className="text-slate-800 font-medium">
                {TKA_LABEL_MAP[form.tkaSubjects[0]]} · {TKA_LABEL_MAP[form.tkaSubjects[1]]}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-slate-500">MBTI & Holland</dt>
              <dd className="font-mono font-semibold text-pink-700">
                {form.mbti} · {form.hollandPrimary}-{form.hollandSecondary}
              </dd>
            </div>
          </dl>

          <button
            type="submit"
            className="hidden lg:flex w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 hover:from-purple-800 hover:to-pink-700 active:scale-[0.99] text-white font-display font-bold text-sm items-center justify-center gap-2 transition-all shadow-sm shadow-purple-200"
          >
            Analisis 4 Pilihan Jurusan
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </aside>
    </form>
  );
}
