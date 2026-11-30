import { AlertCircle, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function EmptyPyqState({
  title = 'No verified PYQs available yet.',
  description = 'Under our Strict Official-PYQ-Only policy, no AI-generated or fabricated practice questions are shown. Import official NTA CUET UG English question papers to unlock questions here.',
}: {
  title?: string;
  description?: string;
}) {
  const { user } = useAuth();
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
        {description}
      </p>
      {user?.role === 'ADMIN' ? (
        <Link
          to="/admin"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Upload className="h-4 w-4" />
          Open Official PYQ Importer
        </Link>
      ) : (
        <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
          Log in as Admin (<span className="font-mono">admin@cuetprep.in</span>) to upload NTA PDFs, CSVs, or JSON sheets.
        </p>
      )}
    </div>
  );
}
