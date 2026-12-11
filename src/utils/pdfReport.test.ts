import test from 'node:test';
import assert from 'node:assert/strict';
import {buildStudentReportPdfBlob} from './pdfReport';
import {createConsultationRecord, DEMO_CONSULTATION_INPUT} from './storage';

test('buildStudentReportPdfBlob produces a valid non-empty PDF blob and filename per student', async () => {
  const record = createConsultationRecord(DEMO_CONSULTATION_INPUT, 'Catatan uji coba Guru BK');
  const {blob, filename} = buildStudentReportPdfBlob(record);

  assert.equal(filename, 'Laporan_BK_Nadia_Putri_Pratama.pdf');
  assert.equal(blob.type, 'application/pdf');
  assert.ok(blob.size > 1500, `Expected PDF size > 1500 bytes, got ${blob.size}`);

  const headerBytes = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
  const headerText = new TextDecoder().decode(headerBytes);
  assert.equal(headerText, '%PDF-');
});
