import fs from 'fs';
import path from 'path';
import { WorkspaceData } from '../types.js';
import { createInitialWorkspaceData } from './seedData.js';

const IS_VERCEL = Boolean(process.env.VERCEL);
const LOCAL_DATA_DIR = path.resolve(process.cwd(), '.data');
// Vercel Serverless Functions have a read-only filesystem except /tmp (ephemeral until Postgres migration).
const DATA_DIR = IS_VERCEL ? '/tmp/wayfarer-data' : LOCAL_DATA_DIR;
const DB_PATH = path.join(DATA_DIR, 'wayfarer-db.json');

function ensureDbExists(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const bundledDb = path.join(LOCAL_DATA_DIR, 'wayfarer-db.json');
    if (IS_VERCEL && fs.existsSync(bundledDb)) {
      fs.copyFileSync(bundledDb, DB_PATH);
      return;
    }
    const initial = createInitialWorkspaceData();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
  }
}

export function readWorkspace(): WorkspaceData {
  ensureDbExists();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as WorkspaceData;
  } catch {
    const initial = createInitialWorkspaceData();
    writeWorkspace(initial);
    return initial;
  }
}

export function writeWorkspace(data: WorkspaceData): WorkspaceData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
  return data;
}

export function resetWorkspace(): WorkspaceData {
  const fresh = createInitialWorkspaceData();
  return writeWorkspace(fresh);
}
