import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ProjectNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF9] px-6 text-center text-[#111110]">
      <p className="font-mono text-xs uppercase tracking-widest text-stone-500">
        404 / Not Found
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">
        Project unavailable
      </h1>
      <p className="mt-2 max-w-md text-sm text-stone-600">
        This project either does not exist or is still saved as a draft.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 font-mono text-xs text-[#111110] transition-colors hover:border-stone-500"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Return to Showcase</span>
      </Link>
    </div>
  );
}
