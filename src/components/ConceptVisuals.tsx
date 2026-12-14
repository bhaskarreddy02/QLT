import type { FeatureMapConfig } from '../quantum/kernel';

/**
 * Minimalist animated SVG: straight dashed line vs. curved decision boundary.
 */
export function BoundaryConceptSvg() {
  return (
    <svg
      viewBox="0 0 240 130"
      className="w-full max-w-[240px] h-auto rounded-xl border border-slate-200 bg-[#f8fafc]"
      role="img"
      aria-label="Animated comparison of straight vs curved decision boundary"
    >
      {/* Left class: filled coral dots */}
      <circle cx="52" cy="34" r="6" fill="#e11d48" />
      <circle cx="72" cy="52" r="7" fill="#e11d48" />
      <circle cx="88" cy="30" r="5" fill="#e11d48" />
      <circle cx="62" cy="82" r="6" fill="#e11d48" />
      <circle cx="96" cy="68" r="5" fill="#e11d48" />
      <circle cx="78" cy="102" r="6" fill="#e11d48" />

      {/* Right class: hollow ocean blue rings */}
      <circle cx="152" cy="40" r="6" fill="none" stroke="#0284c7" strokeWidth="2" />
      <circle cx="174" cy="28" r="5" fill="none" stroke="#0284c7" strokeWidth="2" />
      <circle cx="188" cy="64" r="6" fill="none" stroke="#0284c7" strokeWidth="2" />
      <circle cx="140" cy="76" r="5" fill="none" stroke="#0284c7" strokeWidth="2" />
      <circle cx="162" cy="92" r="7" fill="none" stroke="#0284c7" strokeWidth="2" />
      <circle cx="192" cy="100" r="5" fill="none" stroke="#0284c7" strokeWidth="2" />

      {/* Straight linear boundary (dashed) */}
      <line
        x1="120"
        y1="16"
        x2="120"
        y2="114"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />

      {/* Curved non-linear boundary with subtle pulse */}
      <path
        d="M 118 16 C 95 45, 145 85, 122 114"
        fill="none"
        stroke="#2563eb"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <animate
          attributeName="d"
          values="M 118 16 C 95 45, 145 85, 122 114; M 118 16 C 142 45, 98 85, 122 114; M 118 16 C 95 45, 145 85, 122 114"
          dur="4s"
          repeatCount="indefinite"
        />
      </path>
    </svg>
  );
}

/**
 * Minimalist animated SVG: quantum kernel overlap between two encoded states A and B.
 */
export function KernelOverlapSvg() {
  return (
    <svg
      viewBox="0 0 240 130"
      className="w-full max-w-[240px] h-auto rounded-xl border border-slate-200 bg-[#f8fafc]"
      role="img"
      aria-label="Animated quantum kernel inner product between two states"
    >
      {/* Dashed arc between states */}
      <path
        id="kernelArc"
        d="M 56 62 Q 120 18 184 62"
        fill="none"
        stroke="#2563eb"
        strokeWidth="2"
        strokeDasharray="5 4"
      />

      {/* Traveling signal dot along arc */}
      <circle r="4.5" fill="#2563eb">
        <animateMotion
          dur="2.4s"
          repeatCount="indefinite"
          path="M 56 62 Q 120 18 184 62"
        />
      </circle>

      {/* Bottom baseline & interaction nodes */}
      <line x1="72" y1="72" x2="168" y2="72" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="108" y="66" width="9" height="9" rx="1.5" fill="#0284c7" />
      <rect x="123" y="66" width="9" height="9" rx="1.5" fill="#2563eb" />
      <line x1="80" y1="80" x2="120" y2="98" stroke="#94a3b8" strokeWidth="1.2" />
      <line x1="160" y1="80" x2="120" y2="98" stroke="#94a3b8" strokeWidth="1.2" />
      <circle cx="120" cy="104" r="6" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.8" />

      {/* State A & B nodes */}
      <circle cx="48" cy="70" r="17" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
      <text
        x="48"
        y="74"
        textAnchor="middle"
        fill="#1e40af"
        fontSize="11"
        fontWeight="700"
        fontFamily="monospace"
      >
        φ(x)
      </text>

      <circle cx="192" cy="70" r="17" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
      <text
        x="192"
        y="74"
        textAnchor="middle"
        fill="#0369a1"
        fontSize="11"
        fontWeight="700"
        fontFamily="monospace"
      >
        φ(x′)
      </text>
    </svg>
  );
}

/**
 * Live 2-qubit Feature Map circuit diagram for Chapter 2 (RY vs ZZFeatureMap).
 */
export function FeatureMapCircuitSvg({ config }: { config: FeatureMapConfig }) {
  const isRy = config.type === 'ry_angle';
  const reps = isRy ? 1 : Math.max(1, Math.min(4, config.reps));
  const repW = 195;
  const width = isRy ? 220 : 62 + reps * repW + 20;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 overflow-x-auto">
      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
        <span className="font-semibold text-slate-700">
          Active Feature Map Circuit U(x)
        </span>
        <span className="font-mono text-blue-700">
          {isRy ? 'Product state (no entanglement)' : `ZZFeatureMap × ${reps} reps`}
        </span>
      </div>
      <svg
        width={width}
        height={94}
        viewBox={`0 0 ${width} 94`}
        className="block"
        role="img"
        aria-label="Quantum feature map circuit"
      >
        <text x={8} y={30} fill="#334155" fontSize={10} fontFamily="monospace">
          q₀ |0⟩
        </text>
        <text x={8} y={70} fill="#334155" fontSize={10} fontFamily="monospace">
          q₁ |0⟩
        </text>
        <line x1={48} y1={26} x2={width - 12} y2={26} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={48} y1={66} x2={width - 12} y2={66} stroke="#94a3b8" strokeWidth={1.5} />

        {/* Animated signal pulse along q0 & q1 */}
        <circle r="3" fill="#2563eb">
          <animate
            attributeName="cx"
            from="52"
            to={width - 16}
            dur="2.8s"
            repeatCount="indefinite"
          />
          <animate attributeName="cy" values="26;26" dur="2.8s" repeatCount="indefinite" />
        </circle>
        <circle r="3" fill="#0284c7">
          <animate
            attributeName="cx"
            from="52"
            to={width - 16}
            dur="2.8s"
            repeatCount="indefinite"
          />
          <animate attributeName="cy" values="66;66" dur="2.8s" repeatCount="indefinite" />
        </circle>

        {isRy ? (
          <g>
            <rect x={68} y={13} width={58} height={26} rx={5} fill="#2563eb" />
            <text x={97} y={30} textAnchor="middle" fill="#fff" fontSize={10} fontFamily="monospace">
              RY(x₁)
            </text>
            <rect x={68} y={53} width={58} height={26} rx={5} fill="#2563eb" />
            <text x={97} y={70} textAnchor="middle" fill="#fff" fontSize={10} fontFamily="monospace">
              RY(x₂)
            </text>
          </g>
        ) : (
          Array.from({ length: reps }, (_, r) => {
            const x = 58 + r * repW;
            return (
              <g key={r}>
                {/* H gates */}
                <rect x={x} y={14} width={24} height={24} rx={4} fill="#eff6ff" stroke="#2563eb" />
                <text x={x + 12} y={30} textAnchor="middle" fill="#1d4ed8" fontSize={10} fontFamily="monospace">
                  H
                </text>
                <rect x={x} y={54} width={24} height={24} rx={4} fill="#eff6ff" stroke="#2563eb" />
                <text x={x + 12} y={70} textAnchor="middle" fill="#1d4ed8" fontSize={10} fontFamily="monospace">
                  H
                </text>

                {/* RZ(2x) */}
                <rect x={x + 30} y={14} width={44} height={24} rx={4} fill="#2563eb" />
                <text x={x + 52} y={30} textAnchor="middle" fill="#fff" fontSize={9} fontFamily="monospace">
                  RZ(2x₁)
                </text>
                <rect x={x + 30} y={54} width={44} height={24} rx={4} fill="#2563eb" />
                <text x={x + 52} y={70} textAnchor="middle" fill="#fff" fontSize={9} fontFamily="monospace">
                  RZ(2x₂)
                </text>

                {/* CNOT - RZ(ZZ) - CNOT */}
                <line x1={x + 86} y1={26} x2={x + 86} y2={72} stroke="#0f172a" strokeWidth={1.4} />
                <circle cx={x + 86} cy={26} r={3.5} fill="#0f172a" />
                <circle cx={x + 86} cy={66} r={6.5} fill="#fff" stroke="#0f172a" strokeWidth={1.4} />
                <line x1={x + 82} y1={66} x2={x + 90} y2={66} stroke="#0f172a" strokeWidth={1.4} />
                <line x1={x + 86} y1={62} x2={x + 86} y2={70} stroke="#0f172a" strokeWidth={1.4} />

                <rect x={x + 98} y={54} width={52} height={24} rx={4} fill="#1e40af" />
                <text x={x + 124} y={70} textAnchor="middle" fill="#fff" fontSize={9} fontFamily="monospace">
                  RZ(φ₁₂)
                </text>

                <line x1={x + 162} y1={26} x2={x + 162} y2={72} stroke="#0f172a" strokeWidth={1.4} />
                <circle cx={x + 162} cy={26} r={3.5} fill="#0f172a" />
                <circle cx={x + 162} cy={66} r={6.5} fill="#fff" stroke="#0f172a" strokeWidth={1.4} />
                <line x1={x + 158} y1={66} x2={x + 166} y2={66} stroke="#0f172a" strokeWidth={1.4} />
                <line x1={x + 162} y1={62} x2={x + 162} y2={70} stroke="#0f172a" strokeWidth={1.4} />
              </g>
            );
          })
        )}
      </svg>
    </div>
  );
}

/**
 * Minimalist animated SVG: rotating parameter dials and gradient feedback dot.
 */
export function VariationalPulseSvg() {
  return (
    <svg
      viewBox="0 0 240 130"
      className="w-full max-w-[240px] h-auto rounded-xl border border-slate-200 bg-[#f8fafc]"
      role="img"
      aria-label="Animated variational circuit parameter rotation and gradient update"
    >
      {/* Two rotating parameter dials */}
      {[75, 165].map((cx, idx) => (
        <g key={cx}>
          <circle cx={cx} cy={50} r="22" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
          <line x1={cx} y1={50} x2={cx} y2={33} stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round">
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={`0 ${cx} 50`}
              to={`${idx === 0 ? 360 : -360} ${cx} 50`}
              dur={idx === 0 ? '5s' : '6s'}
              repeatCount="indefinite"
            />
          </line>
          <circle cx={cx} cy={50} r="3" fill="#1e40af" />
          <text
            x={cx}
            y={86}
            textAnchor="middle"
            fill="#334155"
            fontSize="10"
            fontFamily="monospace"
          >
            θ{idx} ± π/2
          </text>
        </g>
      ))}

      {/* Connecting wire with Adam step pulse */}
      <line x1="97" y1="50" x2="143" y2="50" stroke="#94a3b8" strokeWidth="1.5" />
      <circle cy="50" r="3.5" fill="#0284c7">
        <animate attributeName="cx" values="97;143;97" dur="2.2s" repeatCount="indefinite" />
      </circle>

      {/* Bottom loss bar */}
      <line x1="36" y1="108" x2="204" y2="108" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <circle cy="108" r="4.5" fill="#2563eb">
        <animate attributeName="cx" values="48;178;48" dur="3.5s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

/**
 * Minimalist animated SVG: random-axis rotations across qubits + flattening gradient bar.
 */
export function BarrenPlateauSvg() {
  const angles = [0, 45, 20, 0, 65, 0];
  return (
    <svg
      viewBox="0 0 240 130"
      className="w-full max-w-[240px] h-auto rounded-xl border border-slate-200 bg-[#f8fafc]"
      role="img"
      aria-label="Animated random-axis rotations and barren plateau gradient decay"
    >
      {angles.map((deg, idx) => {
        const cx = 35 + idx * 34;
        const cy = 50;
        return (
          <g key={cx}>
            <circle cx={cx} cy={cy} r="15" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
            <g transform={`rotate(${deg} ${cx} ${cy})`}>
              <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <line x1={cx} y1={cy - 8} x2={cx} y2={cy + 8} stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
              <animateTransform
                attributeName="transform"
                type="rotate"
                from={`${deg} ${cx} ${cy}`}
                to={`${deg + 360} ${cx} ${cy}`}
                dur={`${4 + (idx % 3)}s`}
                repeatCount="indefinite"
              />
            </g>
          </g>
        );
      })}

      {/* Gradient magnitude slider */}
      <line x1="30" y1="98" x2="210" y2="98" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <circle cy="98" r="5" fill="#e11d48">
        <animate attributeName="cx" values="195;45;195" dur="4s" repeatCount="indefinite" />
      </circle>
      <text x="120" y="118" textAnchor="middle" fill="#64748b" fontSize="9.5" fontFamily="monospace">
        more qubits → Var[∂C/∂θ₀] → 0
      </text>
    </svg>
  );
}
