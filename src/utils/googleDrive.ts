import type {ConsultationRecord} from '../types/consultation';

export const DRIVE_FOLDER_NAME = 'KonsulJurusan BK - Riska Puspita';
export const DRIVE_RECORDS_FILENAME = 'konsultasi_bk_records.json';

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

interface DriveListResponse {
  files?: DriveFileSummary[];
}

async function driveFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Google Drive error (${res.status})`;
    try {
      const errJson = (await res.json()) as {error?: {message?: string}};
      if (errJson.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // Keep default status message
    }
    throw new Error(message);
  }

  return res;
}

export async function ensureBkFolder(accessToken: string): Promise<string> {
  const query = encodeURIComponent(
    `mimeType='application/vnd.google-apps.folder' and name='${DRIVE_FOLDER_NAME}' and trashed=false`,
  );
  const searchRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&spaces=drive`,
    accessToken,
  );
  const searchData = (await searchRes.json()) as DriveListResponse;

  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await driveFetch('https://www.googleapis.com/drive/v3/files', accessToken, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = (await createRes.json()) as {id: string};
  return created.id;
}

export async function listBkFolderFiles(
  accessToken: string,
  folderId: string,
): Promise<DriveFileSummary[]> {
  const query = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=modifiedTime desc&fields=files(id,name,mimeType,modifiedTime,webViewLink)`,
    accessToken,
  );
  const data = (await res.json()) as DriveListResponse;
  return data.files ?? [];
}

export async function loadRecordsFromDrive(
  accessToken: string,
): Promise<{
  folderId: string;
  recordsFile: DriveFileSummary | null;
  pdfFiles: DriveFileSummary[];
  records: ConsultationRecord[] | null;
}> {
  const folderId = await ensureBkFolder(accessToken);
  const files = await listBkFolderFiles(accessToken, folderId);

  const recordsFile = files.find((f) => f.name === DRIVE_RECORDS_FILENAME) ?? null;
  const pdfFiles = files.filter((f) => f.mimeType === 'application/pdf');

  if (!recordsFile) {
    return {folderId, recordsFile: null, pdfFiles, records: null};
  }

  const mediaRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${recordsFile.id}?alt=media`,
    accessToken,
  );
  const parsed = (await mediaRes.json()) as ConsultationRecord[];

  return {
    folderId,
    recordsFile,
    pdfFiles,
    records: Array.isArray(parsed) ? parsed : null,
  };
}

async function uploadMultipartFile(
  accessToken: string,
  metadata: Record<string, unknown>,
  contentBlob: Blob,
  existingFileId?: string,
): Promise<DriveFileSummary> {
  const boundary = 'konsul_bk_boundary_' + Date.now();
  const metadataPart = JSON.stringify(metadata);
  const contentBuffer = await contentBlob.arrayBuffer();

  const encoder = new TextEncoder();
  const headerPart = encoder.encode(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n--${boundary}\r\nContent-Type: ${contentBlob.type || 'application/octet-stream'}\r\n\r\n`,
  );
  const closingPart = encoder.encode(`\r\n--${boundary}--`);

  const multipartBody = new Blob([headerPart, contentBuffer, closingPart], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const url = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,webViewLink`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,webViewLink`;

  const res = await driveFetch(url, accessToken, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  return (await res.json()) as DriveFileSummary;
}

export async function saveRecordsToDrive(
  accessToken: string,
  folderId: string,
  records: ConsultationRecord[],
  existingFileId?: string,
): Promise<DriveFileSummary> {
  const jsonBlob = new Blob([JSON.stringify(records, null, 2)], {
    type: 'application/json',
  });

  const metadata = existingFileId
    ? {name: DRIVE_RECORDS_FILENAME, mimeType: 'application/json'}
    : {name: DRIVE_RECORDS_FILENAME, mimeType: 'application/json', parents: [folderId]};

  return uploadMultipartFile(accessToken, metadata, jsonBlob, existingFileId);
}

export async function uploadPdfToDrive(
  accessToken: string,
  folderId: string,
  filename: string,
  pdfBlob: Blob,
  existingFileId?: string,
): Promise<DriveFileSummary> {
  const metadata = existingFileId
    ? {name: filename, mimeType: 'application/pdf'}
    : {name: filename, mimeType: 'application/pdf', parents: [folderId]};

  return uploadMultipartFile(accessToken, metadata, pdfBlob, existingFileId);
}

export async function deleteFileFromDrive(accessToken: string, fileId: string): Promise<void> {
  await driveFetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, accessToken, {
    method: 'DELETE',
  });
}
