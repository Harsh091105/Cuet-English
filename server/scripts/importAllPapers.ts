import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../src/lib/prisma.js';
import { env } from '../src/config/env.js';
import {
  commitImportedQuestions,
  parseJsonQuestions,
} from '../src/services/pyqParser.js';

async function main() {
  const papersDir = path.join(env.PYQ_IMPORTS_DIR, 'papers');
  const yearDirs = (await fs.readdir(papersDir, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });

  let totalFiles = 0;
  let totalInserted = 0;
  let totalSkipped = 0;
  let totalErrors = 0;

  for (const yearDir of yearDirs) {
    const fullYearDir = path.join(papersDir, yearDir);
    const files = (await fs.readdir(fullYearDir)).filter((f) => f.endsWith('.json')).sort();

    for (const fileName of files) {
      totalFiles += 1;
      const fullPath = path.join(fullYearDir, fileName);
      const raw = JSON.parse(await fs.readFile(fullPath, 'utf8'));
      const parsed = parseJsonQuestions(raw, {
        examYear: Number(yearDir),
        sourceType: 'OFFICIAL_PYQ',
        sourceReference: `Student-Provided CUET UG ${yearDir} Official Shift JSON (${fileName})`,
      });

      if (parsed.errors.length > 0) {
        totalErrors += parsed.errors.length;
        console.warn(`[WARN] ${yearDir}/${fileName}:`, parsed.errors.slice(0, 3));
      }

      if (parsed.parsed.length === 0) continue;

      const shiftName = parsed.meta?.shiftName || fileName.replace(/\.json$/i, '');
      const examYear = parsed.meta?.examYear || Number(yearDir);

      // Fast idempotent skip if this shift already exists with questions
      const existingShift = await prisma.pyqSource.findFirst({
        where: { examYear, shiftName },
        include: { _count: { select: { questions: true } } },
      });
      if (existingShift && existingShift._count.questions >= parsed.parsed.length) {
        totalSkipped += parsed.parsed.length;
        continue;
      }

      const res = await commitImportedQuestions(parsed.parsed, {
        importedById: admin?.id,
        examName: 'CUET (UG) English (101)',
        examYear,
        shiftName,
        sourceType: 'OFFICIAL_PYQ',
        sourceReference: `Official CUET UG ${examYear} — ${shiftName}`,
        autoGenerateExplanations: true,
        useLlmForExplanations: false, // fast offline deterministic rules during 4,050-question bulk seed
      });

      totalInserted += res.insertedCount;
      totalSkipped += res.skippedDuplicates;

      if (res.unknownChapters.length > 0) {
        console.warn(`[UNKNOWN CHAPTER] ${yearDir}/${fileName}:`, res.unknownChapters);
      }
    }
    console.log(`Completed year ${yearDir} (running total inserted: ${totalInserted})`);
  }

  const [qCount, pCount, vCount, sCount] = await Promise.all([
    prisma.question.count(),
    prisma.rcPassage.count(),
    prisma.vocabularyEntry.count(),
    prisma.pyqSource.count(),
  ]);

  console.log('==============================================');
  console.log(`Processed ${totalFiles} paper files.`);
  console.log(`Inserted: ${totalInserted} | Skipped duplicates: ${totalSkipped} | Parse errors: ${totalErrors}`);
  console.log(`DB Totals -> Shifts: ${sCount} | Questions: ${qCount} | RC Passages: ${pCount} | Vocab Entries: ${vCount}`);
}

main()
  .catch((err) => {
    console.error('Batch import failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
