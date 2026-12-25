import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start justify-center px-6 py-24">
      <p className="font-mono text-xs font-semibold text-accent">
        404
      </p>
      <h1 className="font-display mt-2 text-2xl text-fg">
        Lesson or module not found
      </h1>
      <p className="mt-2 text-sm text-muted">
        The requested course, module, or lesson does not exist. Return to
        the curriculum overview to browse all courses.
      </p>
      <Link
        href="/"
        className="mt-6 btn-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Course Home</span>
      </Link>
    </div>
  );
}
