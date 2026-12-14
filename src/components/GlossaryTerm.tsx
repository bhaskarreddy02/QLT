import { useId } from 'react';
import { ExternalLink } from 'lucide-react';

interface GlossaryTermProps {
  term: string;
  definition: string;
  href?: string;
}

/**
 * Accessible inline jargon tooltip (works on hover and keyboard focus)
 * with optional external reference link (e.g. Wikipedia).
 */
export function GlossaryTerm({ term, definition, href }: GlossaryTermProps) {
  const tipId = useId();

  return (
    <span className="relative inline-block group">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby={tipId}
          className="inline-flex items-baseline gap-0.5 border-b-2 border-dotted border-blue-400 text-blue-700 font-medium hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 rounded-xs"
        >
          <span>{term}</span>
          <ExternalLink className="w-2.5 h-2.5 inline shrink-0 opacity-75" />
        </a>
      ) : (
        <span
          tabIndex={0}
          aria-describedby={tipId}
          className="border-b-2 border-dotted border-blue-400 text-blue-700 font-medium cursor-help focus:outline-none focus:ring-2 focus:ring-blue-500/40 rounded-xs"
        >
          {term}
        </span>
      )}
      <span
        id={tipId}
        role="tooltip"
        className="pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-lg z-30 leading-relaxed"
      >
        <span className="block">{definition}</span>
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
          >
            Read full definition <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </span>
    </span>
  );
}
