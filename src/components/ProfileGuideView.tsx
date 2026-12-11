import {COUNSELOR_NAME, COUNSELOR_ROLE, HOLLAND_CODES, MAJORS_DATABASE} from '../data/majors';
import {CounselorAvatar} from './CounselorAvatar';

export function ProfileGuideView() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Guru BK Profile Card */}
      <section className="lg:col-span-5 bg-gradient-to-br from-pink-50/80 via-white to-purple-50/80 border border-pink-200/80 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-4">
          <CounselorAvatar size="lg" />
          <div>
            <p className="text-xs font-semibold text-pink-700">Konselor Pendidikan SMA</p>
            <h1 className="text-xl font-bold text-purple-950">{COUNSELOR_NAME}</h1>
            <p className="text-sm text-slate-600">{COUNSELOR_ROLE}</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Layanan Bimbingan dan Konseling Karir SMA untuk mendampingi peserta didik kelas XI–XII dalam memilih 4 program studi perguruan tinggi secara objektif, terukur, dan sesuai potensi diri.
        </p>

        <dl className="space-y-2.5 pt-3 border-t border-pink-100 text-xs">
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Basis Data Jurusan</dt>
            <dd className="font-mono font-semibold text-purple-900 tabular-nums">
              {MAJORS_DATABASE.length} Program Studi PTN/PTS
            </dd>
          </div>
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Parameter Konsultasi</dt>
            <dd className="font-semibold text-slate-900">Rapor · TKA · MBTI · RIASEC</dd>
          </div>
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Output Rekomendasi</dt>
            <dd className="font-semibold text-pink-700">4 Jurusan + Peluang Kelulusan</dd>
          </div>
        </dl>
      </section>

      {/* Methodology & Holland Guide */}
      <div className="lg:col-span-7 space-y-6">
        <section className="bg-white border border-purple-200/80 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-purple-950">
            Cara Perhitungan 4 Jurusan & Peluang Kelulusan
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Setiap jurusan dievaluasi menggunakan pembobotan terstruktur agar menghasilkan 4 pilihan dengan keseimbangan terbaik antara kesesuaian diri dan peluang diterima:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[
              {
                title: '01. 3 Nilai Rapor Tertinggi (35%)',
                desc: 'Mengukur kekuatan nilai akademik pada 3 mata pelajaran unggulan SMA terhadap mata kuliah prasyarat jurusan.',
                surface: 'bg-purple-50/70 border-purple-200/80',
                titleColor: 'text-purple-900',
              },
              {
                title: '02. Mapel Pilihan TKA (25%)',
                desc: 'Menilai keselarasan 2 mata pelajaran TKA yang dipilih siswa dengan materi uji seleksi program studi.',
                surface: 'bg-pink-50/70 border-pink-200/80',
                titleColor: 'text-pink-900',
              },
              {
                title: '03. Kode MBTI (20%)',
                desc: 'Memetakan gaya berpikir, pengambilan keputusan, dan ritme kerja mahasiswa pada jurusan tersebut.',
                surface: 'bg-fuchsia-50/60 border-fuchsia-200/80',
                titleColor: 'text-fuchsia-900',
              },
              {
                title: '04. Holland Karir RIASEC (20%)',
                desc: 'Mencocokkan kombinasi minat karir primer dan sekunder dengan lingkungan kerja profesi lulusan.',
                surface: 'bg-violet-50/70 border-violet-200/80',
                titleColor: 'text-violet-900',
              },
            ].map((item) => (
              <div
                key={item.title}
                className={`p-4 rounded-xl border space-y-1 ${item.surface}`}
              >
                <h3 className={`text-sm font-bold ${item.titleColor}`}>{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-purple-100 leading-relaxed">
            Peluang kelulusan dihitung dari selisih rata-rata 3 nilai rapor terhadap ambang batas acuan jurusan, kesesuaian mapel TKA, serta indeks keketatan daya tampung nasional.
          </p>
        </section>

        <section className="bg-white border border-pink-200/80 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold text-purple-950">Ringkasan 6 Tipe Holland Karir (RIASEC)</h2>
          <div className="divide-y divide-pink-100">
            {HOLLAND_CODES.map((h) => (
              <div key={h.code} className="py-2.5 flex items-start gap-3">
                <span className="font-mono text-sm font-bold text-pink-600 w-6 shrink-0">
                  {h.code}
                </span>
                <div className="text-xs">
                  <strong className="text-purple-950">{h.name}</strong> ({h.englishName}) —{' '}
                  <span className="text-slate-600">{h.description}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
