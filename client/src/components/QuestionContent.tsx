export function QuestionContent({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: Array<
    | { type: 'text'; lines: string[] }
    | { type: 'table'; rows: string[][] }
  > = [];

  for (const line of lines) {
    const hasPipe = line.includes('|');
    if (hasPipe) {
      const cells = line
        .split('|')
        .map((c) => c.trim())
        .filter((c, idx, arr) => !(c === '' && (idx === 0 || idx === arr.length - 1)));
      if (cells.length >= 2) {
        const last = blocks[blocks.length - 1];
        if (last && last.type === 'table') {
          last.rows.push(cells);
        } else {
          blocks.push({ type: 'table', rows: [cells] });
        }
        continue;
      }
    }

    const last = blocks[blocks.length - 1];
    if (last && last.type === 'text') {
      last.lines.push(line);
    } else {
      blocks.push({ type: 'text', lines: [line] });
    }
  }

  return (
    <div className="space-y-3">
      {blocks.map((block, bIdx) => {
        if (block.type === 'text') {
          const content = block.lines.join('\n').trim();
          if (!content) return null;
          return (
            <p
              key={bIdx}
              className="whitespace-pre-line text-[15px] font-medium leading-relaxed text-slate-900 dark:text-slate-100"
            >
              {content}
            </p>
          );
        }

        const [header, ...body] = block.rows;
        return (
          <div
            key={bIdx}
            className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700"
          >
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  {header.map((cell, cIdx) => (
                    <th key={cIdx} className="border-b border-slate-200 px-3 py-2 dark:border-slate-700">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {body.map((row, rIdx) => (
                  <tr key={rIdx} className="bg-white dark:bg-slate-900">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-2 text-slate-800 dark:text-slate-200">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
