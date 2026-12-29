import { exportDB, importInto } from 'dexie-export-import';
import { db, getLocalDateKey, type ToeicMasterDB } from './database';

async function blobToText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read backup blob'));
    reader.readAsText(blob);
  });
}

export async function exportDatabaseJson(database: ToeicMasterDB = db): Promise<string> {
  const blob = await exportDB(database, {
    prettyJson: true,
  });
  return blobToText(blob);
}

export async function importDatabaseJson(
  fileOrJson: Blob | File | string,
  database: ToeicMasterDB = db
): Promise<void> {
  let jsonText: string;
  let blob: Blob;

  if (typeof fileOrJson === 'string') {
    jsonText = fileOrJson;
    blob = new Blob([jsonText], { type: 'application/json' });
  } else {
    jsonText = await blobToText(fileOrJson);
    blob = fileOrJson;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Fichier JSON invalide : impossible de parser la sauvegarde.');
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as { formatName?: string }).formatName !== 'dexie'
  ) {
    throw new Error('Format de sauvegarde non reconnu (export Dexie attendu).');
  }

  const dataTables = (parsed as { data?: { tables?: Array<{ name?: string }> } }).data?.tables;
  const hasPlaylistsTable =
    Array.isArray(dataTables) && dataTables.some((t) => t?.name === 'vocabPlaylists');

  await importInto(database, blob, {
    clearTablesBeforeImport: true,
    overwriteValues: true,
    acceptNameDiff: true,
    acceptVersionDiff: true,
  });

  if (!hasPlaylistsTable) {
    await database.vocabPlaylists.clear();
  }
}

export async function downloadBackup(database: ToeicMasterDB = db): Promise<string> {
  const json = await exportDatabaseJson(database);
  const fileName = `toeic-master-backup-${getLocalDateKey()}.json`;

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  return fileName;
}
