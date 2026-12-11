import {useEffect, useState} from 'react';
import type {User} from 'firebase/auth';
import {
  ClipboardList,
  GraduationCap,
  History,
  Plus,
  UserCircle2,
} from 'lucide-react';
import {ConfirmModal} from './components/ConfirmModal';
import {ConsultationForm} from './components/ConsultationForm';
import {HistoryView} from './components/HistoryView';
import {ProfileGuideView} from './components/ProfileGuideView';
import {RecommendationResults} from './components/RecommendationResults';
import {COUNSELOR_NAME} from './data/majors';
import type {ConsultationInput, ConsultationRecord} from './types/consultation';
import {getAccessToken, googleSignIn, initAuth, logout} from './utils/googleAuth';
import {
  deleteFileFromDrive,
  DRIVE_RECORDS_FILENAME,
  ensureBkFolder,
  listBkFolderFiles,
  loadRecordsFromDrive,
  saveRecordsToDrive,
  uploadPdfToDrive,
  type DriveFileSummary,
} from './utils/googleDrive';
import {buildStudentReportPdfBlob} from './utils/pdfReport';
import {
  createConsultationRecord,
  DEMO_CONSULTATION_INPUT,
  loadConsultationRecords,
  saveConsultationRecords,
} from './utils/storage';

type TabKey = 'konsultasi' | 'hasil' | 'riwayat' | 'profil';

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  action: () => Promise<void>;
}

export default function App() {
  const [records, setRecords] = useState<ConsultationRecord[]>(() => loadConsultationRecords());
  const [activeTab, setActiveTab] = useState<TabKey>('konsultasi');
  const [activeRecordId, setActiveRecordId] = useState<string | null>(() => {
    const loaded = loadConsultationRecords();
    return loaded[0]?.id ?? null;
  });
  const [formInitialInput, setFormInitialInput] = useState<ConsultationInput>(
    DEMO_CONSULTATION_INPUT,
  );
  const [formKey, setFormKey] = useState(0);

  // Google Drive Auth & Sync State (access token cached strictly in memory via googleAuth.ts)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [isDriveBusy, setIsDriveBusy] = useState(false);
  const [driveFeedback, setDriveFeedback] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
  const [driveRecordsFileId, setDriveRecordsFileId] = useState<string | null>(null);
  const [drivePdfFiles, setDrivePdfFiles] = useState<DriveFileSummary[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    saveConsultationRecords(records);
  }, [records]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGoogleUser(user);
        setIsGoogleConnected(true);
      },
      () => {
        setGoogleUser(null);
        setIsGoogleConnected(false);
        setDriveFolderId(null);
        setDriveRecordsFileId(null);
        setDrivePdfFiles([]);
      },
    );
    return () => unsubscribe();
  }, []);

  const refreshDriveState = async (token: string) => {
    const loaded = await loadRecordsFromDrive(token);
    setDriveFolderId(loaded.folderId);
    setDriveRecordsFileId(loaded.recordsFile?.id ?? null);
    setDrivePdfFiles(loaded.pdfFiles);
    return loaded;
  };

  const handleConnectGoogle = async () => {
    setDriveError(null);
    setDriveFeedback(null);
    setIsDriveBusy(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setIsGoogleConnected(true);
        const loaded = await refreshDriveState(result.accessToken);
        if (loaded.records && loaded.records.length > 0) {
          setDriveFeedback(
            `Terhubung ke Google Drive (${loaded.records.length} data konsultasi ditemukan di Drive). Klik "Muat dari Drive" untuk menyinkronkan.`,
          );
        } else {
          setDriveFeedback('Berhasil terhubung ke Google Drive.');
        }
      }
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'Gagal masuk ke akun Google.',
      );
    } finally {
      setIsDriveBusy(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    await logout();
    setGoogleUser(null);
    setIsGoogleConnected(false);
    setDriveFolderId(null);
    setDriveRecordsFileId(null);
    setDrivePdfFiles([]);
    setDriveFeedback(null);
    setDriveError(null);
  };

  const handleSyncSaveToDrive = async () => {
    setDriveError(null);
    setDriveFeedback(null);
    const token = await getAccessToken();
    if (!token) {
      setIsGoogleConnected(false);
      setDriveError('Sesi Google Drive berakhir. Silakan Sign in with Google kembali.');
      return;
    }

    const executeSave = async (folderId: string, existingId?: string) => {
      setIsDriveBusy(true);
      try {
        const saved = await saveRecordsToDrive(token, folderId, records, existingId);
        setDriveRecordsFileId(saved.id);
        const files = await listBkFolderFiles(token, folderId);
        setDrivePdfFiles(files.filter((f) => f.mimeType === 'application/pdf'));
        setDriveFeedback(
          `Berhasil menyimpan ${records.length} data konsultasi ke Google Drive (${DRIVE_RECORDS_FILENAME}).`,
        );
      } catch (err) {
        setDriveError(err instanceof Error ? err.message : 'Gagal menyimpan ke Google Drive.');
      } finally {
        setIsDriveBusy(false);
      }
    };

    try {
      setIsDriveBusy(true);
      const folderId = driveFolderId ?? (await ensureBkFolder(token));
      setDriveFolderId(folderId);
      const files = await listBkFolderFiles(token, folderId);
      const existingFile = files.find((f) => f.name === DRIVE_RECORDS_FILENAME);
      setIsDriveBusy(false);

      if (existingFile) {
        setPendingConfirm({
          title: 'Perbarui Data di Google Drive?',
          description: `File "${DRIVE_RECORDS_FILENAME}" sudah ada di folder Google Drive Anda. Menimpanya akan memperbarui isi file tersebut dengan ${records.length} data konsultasi saat ini.`,
          confirmLabel: 'Ya, Perbarui File Drive',
          action: () => executeSave(folderId, existingFile.id),
        });
      } else {
        await executeSave(folderId);
      }
    } catch (err) {
      setIsDriveBusy(false);
      setDriveError(err instanceof Error ? err.message : 'Gagal mengakses folder Google Drive.');
    }
  };

  const handleSyncLoadFromDrive = async () => {
    setDriveError(null);
    setDriveFeedback(null);
    const token = await getAccessToken();
    if (!token) {
      setIsGoogleConnected(false);
      setDriveError('Sesi Google Drive berakhir. Silakan Sign in with Google kembali.');
      return;
    }

    setIsDriveBusy(true);
    try {
      const loaded = await refreshDriveState(token);
      if (loaded.records && loaded.records.length > 0) {
        setRecords(loaded.records);
        setActiveRecordId(loaded.records[0]?.id ?? null);
        setDriveFeedback(
          `Berhasil memuat ${loaded.records.length} data konsultasi dari Google Drive.`,
        );
      } else {
        setDriveFeedback('Belum ada file cadangan data konsultasi di folder Google Drive.');
      }
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Gagal memuat dari Google Drive.');
    } finally {
      setIsDriveBusy(false);
    }
  };

  const handleSavePdfToDrive = async (record: ConsultationRecord) => {
    setDriveError(null);
    setDriveFeedback(null);
    const token = await getAccessToken();
    if (!token) {
      setIsGoogleConnected(false);
      setDriveError('Sesi Google Drive berakhir. Silakan Sign in with Google kembali.');
      return;
    }

    const {blob, filename} = buildStudentReportPdfBlob(record);

    const executeUpload = async (folderId: string, existingPdfId?: string) => {
      setIsDriveBusy(true);
      try {
        await uploadPdfToDrive(token, folderId, filename, blob, existingPdfId);
        const files = await listBkFolderFiles(token, folderId);
        setDrivePdfFiles(files.filter((f) => f.mimeType === 'application/pdf'));
        setDriveFeedback(`Laporan PDF "${filename}" berhasil disimpan ke Google Drive.`);
      } catch (err) {
        setDriveError(err instanceof Error ? err.message : 'Gagal mengunggah PDF ke Google Drive.');
      } finally {
        setIsDriveBusy(false);
      }
    };

    try {
      setIsDriveBusy(true);
      const folderId = driveFolderId ?? (await ensureBkFolder(token));
      setDriveFolderId(folderId);
      const files = await listBkFolderFiles(token, folderId);
      const existingPdf = files.find((f) => f.name === filename);
      setIsDriveBusy(false);

      if (existingPdf) {
        setPendingConfirm({
          title: 'Perbarui Laporan PDF di Google Drive?',
          description: `File "${filename}" sudah ada di Google Drive. Apakah Anda ingin menggantinya dengan laporan PDF terbaru?`,
          confirmLabel: 'Ya, Perbarui PDF',
          action: () => executeUpload(folderId, existingPdf.id),
        });
      } else {
        await executeUpload(folderId);
      }
    } catch (err) {
      setIsDriveBusy(false);
      setDriveError(err instanceof Error ? err.message : 'Gagal memeriksa file di Google Drive.');
    }
  };

  const handleRequestDeleteDriveFile = (file: DriveFileSummary) => {
    setPendingConfirm({
      title: 'Hapus File dari Google Drive?',
      description: `File "${file.name}" akan dihapus permanen dari folder Google Drive Anda.`,
      confirmLabel: 'Ya, Hapus File',
      destructive: true,
      action: async () => {
        const token = await getAccessToken();
        if (!token) {
          setIsGoogleConnected(false);
          setDriveError('Sesi Google Drive berakhir. Silakan masuk kembali.');
          return;
        }
        setIsDriveBusy(true);
        try {
          await deleteFileFromDrive(token, file.id);
          setDrivePdfFiles((prev) => prev.filter((f) => f.id !== file.id));
          setDriveFeedback(`File "${file.name}" telah dihapus dari Google Drive.`);
        } catch (err) {
          setDriveError(err instanceof Error ? err.message : 'Gagal menghapus file di Drive.');
        } finally {
          setIsDriveBusy(false);
        }
      },
    });
  };

  const activeRecord =
    records.find((r) => r.id === activeRecordId) ?? records[0] ?? null;

  const handleAnalyzeSubmit = (input: ConsultationInput) => {
    const newRecord = createConsultationRecord(input);
    setRecords((prev) => [newRecord, ...prev]);
    setActiveRecordId(newRecord.id);
    setFormInitialInput(input);
    setDriveFeedback(null);
    setActiveTab('hasil');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleSaveNotes = (recordId: string, notes: string) => {
    setRecords((prev) =>
      prev.map((rec) =>
        rec.id === recordId ? {...rec, counselorNotes: notes} : rec,
      ),
    );
  };

  const handleSelectRecord = (record: ConsultationRecord) => {
    setActiveRecordId(record.id);
    setFormInitialInput(record.input);
    setDriveFeedback(null);
    setActiveTab('hasil');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleDeleteRecord = (recordId: string) => {
    setRecords((prev) => {
      const next = prev.filter((r) => r.id !== recordId);
      if (activeRecordId === recordId) {
        setActiveRecordId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleStartNewSession = () => {
    setFormInitialInput({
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
    });
    setFormKey((k) => k + 1);
    setActiveTab('konsultasi');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const navItems: {key: TabKey; label: string; mobileLabel: string; icon: typeof ClipboardList}[] = [
    {key: 'konsultasi', label: 'Konsultasi', mobileLabel: 'Konsultasi', icon: ClipboardList},
    {key: 'hasil', label: '4 Jurusan', mobileLabel: '4 Jurusan', icon: GraduationCap},
    {key: 'riwayat', label: 'Riwayat BK', mobileLabel: 'Riwayat', icon: History},
    {key: 'profil', label: 'Profil & Panduan', mobileLabel: 'Profil BK', icon: UserCircle2},
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#FDF6FA] via-[#FBF5FF] to-[#F6F2FD] text-slate-900">
      {/* Top Bar: Mobile compact 48px, Desktop 3-Zone Contract */}
      <header className="no-print sticky top-0 z-30 h-12 lg:h-16 bg-white/90 backdrop-blur-md border-b border-pink-200/70">
        <div className="max-w-6xl mx-auto h-full px-4 lg:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('konsultasi')}
            className="font-display text-base lg:text-lg font-extrabold tracking-tight text-purple-900 whitespace-nowrap shrink-0 text-left"
          >
            KonsulJurusan BK
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-pink-500 text-purple-800 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-purple-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Contextual Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleStartNewSession}
              className="min-h-[36px] lg:min-h-[40px] px-3 lg:px-4 py-1.5 rounded-xl bg-gradient-to-r from-purple-700 to-pink-600 hover:from-purple-800 hover:to-pink-700 text-white text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm shadow-purple-200"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Sesi Baru
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 lg:px-6 pt-5 pb-20 lg:py-8">
        {activeTab === 'konsultasi' && (
          <ConsultationForm
            key={formKey}
            initialInput={formInitialInput}
            onSubmit={handleAnalyzeSubmit}
          />
        )}

        {activeTab === 'hasil' && (
          <RecommendationResults
            record={activeRecord}
            isGoogleConnected={isGoogleConnected}
            isDriveBusy={isDriveBusy}
            driveFeedback={driveFeedback}
            onSaveNotes={handleSaveNotes}
            onSavePdfToDrive={handleSavePdfToDrive}
            onConnectGoogle={handleConnectGoogle}
            onEditInput={() => {
              if (activeRecord) {
                setFormInitialInput(activeRecord.input);
                setFormKey((k) => k + 1);
              }
              setActiveTab('konsultasi');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
          />
        )}

        {activeTab === 'riwayat' && (
          <HistoryView
            records={records}
            activeRecordId={activeRecord?.id ?? null}
            googleUserEmail={googleUser?.email ?? null}
            isGoogleConnected={isGoogleConnected}
            isDriveBusy={isDriveBusy}
            driveFeedback={driveFeedback}
            driveError={driveError}
            drivePdfFiles={drivePdfFiles}
            onConnectGoogle={handleConnectGoogle}
            onDisconnectGoogle={handleDisconnectGoogle}
            onSyncSaveToDrive={handleSyncSaveToDrive}
            onSyncLoadFromDrive={handleSyncLoadFromDrive}
            onDeleteDriveFile={handleRequestDeleteDriveFile}
            onSelectRecord={handleSelectRecord}
            onDeleteRecord={handleDeleteRecord}
            onStartNew={handleStartNewSession}
          />
        )}

        {activeTab === 'profil' && <ProfileGuideView />}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="no-print hidden lg:block border-t border-pink-200/70 bg-white/80 py-5">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-slate-600">
          <span>Layanan Bimbingan & Konseling SMA · Konselor: {COUNSELOR_NAME}</span>
          <span>Pemetaan 4 Jurusan Berbasis Rapor, TKA, MBTI & Holland Karir</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (56px, total sticky < 13% of 844px) */}
      <nav
        aria-label="Navigasi Mobile"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-white/95 backdrop-blur-md border-t border-pink-200/80"
      >
        <div className="grid grid-cols-4 h-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] flex flex-col items-center justify-center transition-colors ${
                  active ? 'text-purple-700' : 'text-slate-500 hover:text-pink-600'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${active ? 'stroke-[2.25] text-pink-600' : 'stroke-[1.75]'}`}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Explicit Confirmation Dialog for Google Drive File Overwrites / Deletions */}
      <ConfirmModal
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? ''}
        description={pendingConfirm?.description ?? ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        destructive={pendingConfirm?.destructive}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={async () => {
          const act = pendingConfirm?.action;
          setPendingConfirm(null);
          if (act) {
            await act();
          }
        }}
      />
    </div>
  );
}
