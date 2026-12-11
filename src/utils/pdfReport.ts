import {jsPDF} from 'jspdf';
import {
  COUNSELOR_NAME,
  COUNSELOR_ROLE,
  HOLLAND_MAP,
  MBTI_MAP,
  SUBJECT_LABEL_MAP,
  TKA_LABEL_MAP,
} from '../data/majors';
import type {ConsultationRecord} from '../types/consultation';

function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_');
  return cleaned || 'Siswa';
}

function formatDateId(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function buildStudentReportPdfBlob(record: ConsultationRecord): {
  blob: Blob;
  filename: string;
} {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Top Header Banner (Soft Purple & Pink Accent)
  doc.setFillColor(107, 33, 168); // Purple 800
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'F');
  doc.setFillColor(219, 39, 119); // Pink 600 accent strip at bottom of header
  doc.rect(margin, y + 21.5, contentWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('LAPORAN HASIL KONSULTASI JURUSAN SMA', margin + 6, y + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Layanan Bimbingan & Konseling · Konselor: ${COUNSELOR_NAME}`,
    margin + 6,
    y + 15.5,
  );
  doc.text(`Tanggal: ${formatDateId(record.createdAt)}`, pageWidth - margin - 6, y + 15.5, {
    align: 'right',
  });

  y += 30;

  // Student Profile Box
  const {input, raporAverage, recommendations} = record;
  const mbtiInfo = MBTI_MAP[input.mbti];
  const hollandText = `${input.hollandPrimary}-${input.hollandSecondary} (${HOLLAND_MAP[input.hollandPrimary].name} & ${HOLLAND_MAP[input.hollandSecondary].name})`;

  doc.setFillColor(253, 242, 248); // Soft pink 50
  doc.setDrawColor(244, 114, 182); // Pink 400
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, 34, 2.5, 2.5, 'FD');

  doc.setTextColor(59, 7, 100); // Purple 950
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`${input.studentName}  (${input.studentClass})`, margin + 5, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);

  const raporText = input.topRapor
    .map((r) => `${SUBJECT_LABEL_MAP[r.subjectId]} (${r.score})`)
    .join(', ');
  const tkaText = `${TKA_LABEL_MAP[input.tkaSubjects[0]]} & ${TKA_LABEL_MAP[input.tkaSubjects[1]]}`;

  doc.text(`3 Nilai Rapor Tertinggi: ${raporText}  |  Rata-rata: ${raporAverage}`, margin + 5, y + 14);
  doc.text(`Pilihan Mapel TKA: ${tkaText}`, margin + 5, y + 20.5);
  doc.text(
    `Kode MBTI: ${input.mbti} (${mbtiInfo.nickname})  |  Holland Karir: ${hollandText}`,
    margin + 5,
    y + 27,
  );

  y += 41;

  // Section Title: 4 Pilihan Jurusan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(88, 28, 135);
  doc.text('4 PILIHAN JURUSAN REKOMENDASI & PELUANG KELULUSAN', margin, y);
  y += 5;

  recommendations.forEach((rec) => {
    const reasonsText = rec.matchReasons.join(' ');
    const reasonLines = doc.splitTextToSize(`Alasan: ${reasonsText}`, contentWidth - 10) as string[];
    const strategyLines = doc.splitTextToSize(
      `Strategi: ${rec.strategyTip}`,
      contentWidth - 10,
    ) as string[];
    const cardHeight = 25 + reasonLines.length * 4 + strategyLines.length * 4;

    ensureSpace(cardHeight + 4);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(rec.rank === 1 ? 219 : 216, rec.rank === 1 ? 39 : 180, rec.rank === 1 ? 119 : 254);
    doc.setLineWidth(rec.rank === 1 ? 0.5 : 0.3);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 2.5, 2.5, 'FD');

    // Major title & rank
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(59, 7, 100);
    doc.text(`${rec.rank}. ${rec.major.name}`, margin + 5, y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Rumpun: ${rec.major.rumpun}  ·  Keketatan: ${rec.major.competitiveness}  ·  Jalur: ${rec.major.recommendedPathways.join(', ')}`,
      margin + 5,
      y + 11.5,
    );

    // Scores line
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(126, 34, 206); // Purple 700
    doc.text(`Kecocokan: ${rec.suitabilityScore}%`, margin + 5, y + 17.5);
    doc.setTextColor(190, 24, 93); // Pink 700
    doc.text(
      `Peluang Kelulusan: ${rec.admissionProbability}% (${rec.chanceCategory})`,
      margin + 48,
      y + 17.5,
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Rapor ${rec.breakdown.raporFit}% · TKA ${rec.breakdown.tkaFit}% · MBTI ${rec.breakdown.mbtiFit}% · Holland ${rec.breakdown.hollandFit}%`,
      pageWidth - margin - 5,
      y + 17.5,
      {align: 'right'},
    );

    // Reasons & Strategy
    let innerY = y + 23;
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(reasonLines, margin + 5, innerY);
    innerY += reasonLines.length * 4 + 1;

    doc.setTextColor(88, 28, 135);
    doc.text(strategyLines, margin + 5, innerY);

    y += cardHeight + 4;
  });

  // Counselor Notes & Sign-Off Block
  const notesText = record.counselorNotes.trim() || 'Belum ada catatan tambahan.';
  const noteLines = doc.splitTextToSize(notesText, contentWidth - 10) as string[];
  const signBlockHeight = 28 + noteLines.length * 4.2;

  ensureSpace(signBlockHeight + 4);

  doc.setFillColor(250, 245, 255); // Purple 50
  doc.setDrawColor(192, 132, 252);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, signBlockHeight, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(88, 28, 135);
  doc.text(`Catatan Konsultasi Guru BK (${COUNSELOR_NAME}):`, margin + 5, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(noteLines, margin + 5, y + 12);

  const sigY = y + 16 + noteLines.length * 4.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(59, 7, 100);
  doc.text(COUNSELOR_NAME, pageWidth - margin - 6, sigY + 4, {align: 'right'});
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(COUNSELOR_ROLE, pageWidth - margin - 6, sigY + 8.5, {align: 'right'});

  const filename = `Laporan_BK_${sanitizeFilename(input.studentName)}.pdf`;
  const blob = doc.output('blob');
  return {blob, filename};
}

export function downloadStudentReportPdf(record: ConsultationRecord): string {
  const {blob, filename} = buildStudentReportPdfBlob(record);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
