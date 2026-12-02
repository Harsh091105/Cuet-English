import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from both dev (src/) and compiled (dist/src/) depths
for (const rel of ['../../.env', '../../../.env', '../../../../.env']) {
  const candidate = path.resolve(__dirname, rel);
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate });
  }
}

function resolveProjectDir(folderName: string): string {
  const candidates = [
    path.resolve(process.cwd(), folderName),
    path.resolve(process.cwd(), '..', folderName),
    path.resolve(__dirname, `../../${folderName}`),
    path.resolve(__dirname, `../../../${folderName}`),
    path.resolve(__dirname, `../../../../${folderName}`),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.resolve(__dirname, `../../../${folderName}`);
}

export const env = {
  PORT: Number(process.env.PORT || 4000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  JWT_SECRET: process.env.JWT_SECRET || 'cuet-ug-english-srcc-prep-secret-local-dev-2026',
  GEMINI_API_KEY: (process.env.GEMINI_API_KEY || '').trim(),
  OPENAI_API_KEY: (process.env.OPENAI_API_KEY || '').trim(),
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  PYQ_IMPORTS_DIR: resolveProjectDir('pyq-imports'),
};
