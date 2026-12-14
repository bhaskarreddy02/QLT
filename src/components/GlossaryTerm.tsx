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
        className="border-b border-dotted border-cyan-400/70 text-cyan-200 cursor-help focus:outline-none focus:ring-1 focus:ring-cyan-400 rounded-xs"
      >
        {term}
      </span>
      <span
        id={tipId}
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-xs text-slate-200 shadow-xl z-30 leading-relaxed"
      >
        {definition}
      </span>
    </span>
  );
}
