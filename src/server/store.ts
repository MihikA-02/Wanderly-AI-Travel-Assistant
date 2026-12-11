import fs from 'fs';
import path from 'path';
import { WorkspaceData } from '../types';
import { createInitialWorkspaceData } from './seedData';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'wayfarer-db.json');

function ensureDbExists(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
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
