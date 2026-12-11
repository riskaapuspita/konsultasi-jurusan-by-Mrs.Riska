import {useState} from 'react';
import {
  ChevronRight,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FileDown,
  FolderOpen,
  LogOut,
  Search,
  Trash2,
} from 'lucide-react';
import {TKA_LABEL_MAP} from '../data/majors';
import type {ConsultationRecord} from '../types/consultation';
import {DRIVE_FOLDER_NAME, type DriveFileSummary} from '../utils/googleDrive';
import {downloadStudentReportPdf} from '../utils/pdfReport';
import {GoogleSignInButton} from './GoogleSignInButton';

interface HistoryViewProps {
  records: ConsultationRecord[];
  activeRecordId: string | null;
  googleUserEmail: string | null;
  isGoogleConnected: boolean;
  isDriveBusy: boolean;
  driveFeedback: string | null;
  driveError: string | null;
  drivePdfFiles: DriveFileSummary[];
  onConnectGoogle: () => void;
  onDisconnectGoogle: () => void;
  onSyncSaveToDrive: () => void;
  onSyncLoadFromDrive: () => void;
  onDeleteDriveFile: (file: DriveFileSummary) => void;
  onSelectRecord: (record: ConsultationRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onStartNew: () => void;
}

export function HistoryView({
  records,
  activeRecordId,
  googleUserEmail,
  isGoogleConnected,
  isDriveBusy,
  driveFeedback,
  driveError,
  drivePdfFiles,
  onConnectGoogle,
  onDisconnectGoogle,
  onSyncSaveToDrive,
  onSyncLoadFromDrive,
  onDeleteDriveFile,
  onSelectRecord,
  onDeleteRecord,
  onStartNew,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = records.filter((rec) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const topMajorName = rec.recommendations[0]?.major.name.toLowerCase() ?? '';
    return (
      rec.input.studentName.toLowerCase().includes(q) ||
      rec.input.studentClass.toLowerCase().includes(q) ||
      rec.input.mbti.toLowerCase().includes(q) ||
      topMajorName.includes(q)
    );
  });

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-5">
      {/* Google Drive Cloud Storage Card */}
      <section className="bg-gradient-to-br from-pink-50/70 via-white to-purple-50/70 border border-pink-200/80 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-purple-950 flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-pink-600 shrink-0" aria-hidden="true" />
              Penyimpanan Google Drive BK
            </h2>
            {isGoogleConnected ? (
              <p className="text-xs text-slate-600">
                Terhubung sebagai{' '}
                <strong className="text-purple-900">{googleUserEmail ?? 'Akun Google'}</strong> ·
                Folder: <span className="font-medium text-pink-700">{DRIVE_FOLDER_NAME}</span>
              </p>
            ) : (
              <p className="text-xs text-slate-600">
                Masuk dengan akun Google untuk mencadangkan data konsultasi siswa dan menyimpan file PDF laporan langsung ke Google Drive Anda.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isGoogleConnected ? (
              <>
                <button
                  type="button"
                  disabled={isDriveBusy}
                  onClick={onSyncSaveToDrive}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 hover:from-purple-800 hover:to-pink-700 disabled:opacity-60 text-white text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  <CloudUpload className="w-4 h-4" aria-hidden="true" />
                  Simpan Data ke Drive
                </button>
                <button
                  type="button"
                  disabled={isDriveBusy}
                  onClick={onSyncLoadFromDrive}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 disabled:opacity-60 text-purple-900 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <CloudDownload className="w-4 h-4 text-purple-700" aria-hidden="true" />
                  Muat dari Drive
                </button>
                <button
                  type="button"
                  onClick={onDisconnectGoogle}
                  aria-label="Keluar dari akun Google"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Keluar
                </button>
              </>
            ) : (
              <GoogleSignInButton
                onClick={onConnectGoogle}
                disabled={isDriveBusy}
                label="Sign in with Google"
              />
            )}
          </div>
        </div>

        {(driveFeedback || driveError) && (
          <div
            role={driveError ? 'alert' : 'status'}
            className={`text-xs font-medium rounded-xl px-3.5 py-2 border ${
              driveError
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-purple-50 border-purple-200 text-purple-900'
            }`}
          >
            {driveError ?? driveFeedback}
          </div>
        )}

        {isGoogleConnected && drivePdfFiles.length > 0 && (
          <div className="pt-3 border-t border-pink-100 space-y-2">
            <h3 className="text-xs font-bold text-purple-950">
              Laporan PDF Tersimpan di Google Drive ({drivePdfFiles.length})
            </h3>
            <div className="divide-y divide-pink-100 bg-white rounded-xl border border-pink-200/70">
              {drivePdfFiles.map((file) => (
                <div
                  key={file.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{file.name}</p>
                    {file.modifiedTime && (
                      <p className="text-[11px] text-slate-500">
                        Diperbarui {formatDate(file.modifiedTime)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-purple-200 text-purple-800 font-semibold hover:bg-purple-50 flex items-center gap-1 whitespace-nowrap"
                      >
                        Buka
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteDriveFile(file)}
                      aria-label={`Hapus file ${file.name} dari Google Drive`}
                      className="min-h-[36px] min-w-[36px] px-2 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Search & Count Header */}
      <div className="bg-white border border-pink-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-purple-950">Riwayat Konsultasi BK</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Total <span className="font-mono font-semibold text-pink-700 tabular-nums">{records.length}</span> sesi tersimpan oleh Riska Puspita, S.Pd
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-purple-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama siswa atau jurusan..."
            aria-label="Cari riwayat konsultasi"
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-pink-200/80 bg-pink-50/30 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-purple-200/80 rounded-2xl p-8 text-center space-y-3">
          <h2 className="text-base font-bold text-purple-950">
            {records.length === 0 ? 'Belum Ada Riwayat Konsultasi' : 'Data Tidak Ditemukan'}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {records.length === 0
              ? 'Mulai konsultasi baru untuk menyimpan pemetaan 4 jurusan dan peluang kelulusan siswa.'
              : 'Coba kata kunci pencarian lain seperti nama siswa, kelas, atau kode MBTI.'}
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 text-white text-sm font-semibold hover:from-purple-800 hover:to-pink-700 transition-all"
          >
            Buat Konsultasi Baru
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rec) => {
            const topRec = rec.recommendations[0];
            const isActive = rec.id === activeRecordId;
            const isConfirming = confirmDeleteId === rec.id;

            return (
              <article
                key={rec.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 flex flex-col justify-between space-y-4 transition-colors ${
                  isActive ? 'border-pink-400 shadow-sm shadow-pink-100/70' : 'border-purple-200/80'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {formatDate(rec.createdAt)} · {rec.input.studentClass} · Rata-rata{' '}
                        <span className="font-mono font-semibold text-purple-800 tabular-nums">
                          {rec.raporAverage}
                        </span>
                      </p>
                      <h2 className="text-base font-bold text-purple-950 truncate mt-0.5">
                        {rec.input.studentName}
                      </h2>
                    </div>

                    <span className="font-mono text-xs font-semibold text-pink-700 shrink-0">
                      {rec.input.mbti} · {rec.input.hollandPrimary}-{rec.input.hollandSecondary}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    TKA: {TKA_LABEL_MAP[rec.input.tkaSubjects[0]]} · {TKA_LABEL_MAP[rec.input.tkaSubjects[1]]}
                  </p>

                  {topRec && (
                    <div className="pt-2 border-t border-pink-100 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 truncate">
                          #1 {topRec.major.name}
                        </span>
                        <span className="font-mono font-semibold text-purple-700 tabular-nums shrink-0">
                          Peluang {topRec.admissionProbability}%
                        </span>
                      </div>
                      <p className="text-slate-500 truncate">
                        Lainnya: {rec.recommendations.slice(1).map((r) => r.major.name).join(', ')}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-pink-100 flex items-center justify-between gap-2">
                  {isConfirming ? (
                    <div className="flex items-center gap-2 w-full justify-between">
                      <span className="text-xs text-rose-700 font-medium">Hapus sesi ini?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteRecord(rec.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
                        >
                          Ya, Hapus
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rec.id)}
                          aria-label={`Hapus konsultasi ${rec.input.studentName}`}
                          className="min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-xl text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadStudentReportPdf(rec)}
                          aria-label={`Unduh PDF laporan ${rec.input.studentName}`}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-pink-200 bg-pink-50/70 hover:bg-pink-100 text-pink-800 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                          PDF
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectRecord(rec)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 hover:from-purple-800 hover:to-pink-700 text-white text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap"
                      >
                        Lihat 4 Jurusan
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
