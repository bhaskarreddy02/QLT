import { useId } from 'react';

interface GlossaryTermProps {
  term: string;
  definition: string;
}

/**
 * Accessible inline jargon tooltip (works on hover and keyboard focus).
 */
export function GlossaryTerm({ term, definition }: GlossaryTermProps) {
  const tipId = useId();

  return (
    <span className="relative inline-block group">
      <span
        tabIndex={0}
        aria-describedby={tipId}
        className="border-b-2 border-dotted border-blue-400 text-blue-700 font-medium cursor-help focus:outline-none focus:ring-2 focus:ring-blue-500/40 rounded-xs"
      >
        {term}
      </span>
      <span
        id={tipId}
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-lg z-30 leading-relaxed"
      >
        {definition}
      </span>
    </span>
  );
}
