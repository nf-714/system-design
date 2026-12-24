import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start justify-center px-6 py-24">
      <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
        Lesson or module not found
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        The requested course, module, or lesson does not exist. Return to
        the curriculum overview to browse all courses.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Course Home</span>
      </Link>
    </div>
  );
}
