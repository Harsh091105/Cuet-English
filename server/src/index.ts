import fs from 'node:fs/promises';
import path from 'node:path';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { commitImportedQuestions, parseJsonQuestions } from './services/pyqParser.js';

async function bootstrapPapersIfEmpty() {
  try {
    const papersDir = path.join(env.PYQ_IMPORTS_DIR, 'papers');
    const dirExists = await fs
      .stat(papersDir)
      .then((s) => s.isDirectory())
      .catch(() => false);

    if (!dirExists) {
      console.warn(`Bootstrap skipped: papers folder not found at ${papersDir}`);
      return;
    }

    const existingSources = await prisma.pyqSource.findMany({
      include: { _count: { select: { questions: true } } },
    });
    const completedShiftSet = new Set(
      existingSources
        .filter((s) => s._count.questions >= 45)
        .map((s) => `${s.examYear}::${s.shiftName || ''}`)
    );

    if (completedShiftSet.size >= 81) {
      return;
    }

    console.log(
      `Bootstrap sync starting from ${papersDir} (${completedShiftSet.size}/81 shifts already loaded)...`
    );
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    const yearDirs = (await fs.readdir(papersDir, { withFileTypes: true }))
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    let totalInserted = 0;
    for (const yearDir of yearDirs) {
      const fullYearDir = path.join(papersDir, yearDir);
      const files = (await fs.readdir(fullYearDir)).filter((f) => f.endsWith('.json')).sort();
      for (const fileName of files) {
        const raw = JSON.parse(await fs.readFile(path.join(fullYearDir, fileName), 'utf8'));
        const parsed = parseJsonQuestions(raw, {
          examYear: Number(yearDir),
          sourceType: 'OFFICIAL_PYQ',
          sourceReference: `Official CUET UG ${yearDir} Paper (${fileName})`,
        });
        if (parsed.parsed.length === 0) continue;

        const examYear = parsed.meta?.examYear || Number(yearDir);
        const shiftName = parsed.meta?.shiftName || fileName.replace(/\.json$/i, '');
        if (completedShiftSet.has(`${examYear}::${shiftName}`)) continue;

        const res = await commitImportedQuestions(parsed.parsed, {
          importedById: admin?.id,
          examName: 'CUET (UG) English (101)',
          examYear,
          shiftName,
          sourceType: 'OFFICIAL_PYQ',
          sourceReference: `Official CUET UG ${examYear} — ${shiftName}`,
          autoGenerateExplanations: true,
          useLlmForExplanations: false,
        });
        totalInserted += res.insertedCount;
      }
      console.log(`Bootstrap synced year ${yearDir} (total new questions inserted: ${totalInserted})`);
    }
    const finalCount = await prisma.question.count();
    console.log(`Cloud bootstrap import finished: ${finalCount} official PYQs now in database.`);
  } catch (err) {
    console.error('Background PYQ bootstrap error:', err);
  }
}

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`CUET UG English API server running at http://localhost:${env.PORT}`);
  if (env.NODE_ENV === 'production') {
    void bootstrapPapersIfEmpty();
  }
});
