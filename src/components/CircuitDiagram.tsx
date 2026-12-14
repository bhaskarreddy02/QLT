import { PARAMS_PER_LAYER } from '../quantum/vqc';

interface CircuitDiagramProps {
  depth: number;
  reupload: boolean;
  params: readonly number[];
}

export function CircuitDiagram({
  depth,
  reupload,
  params,
}: CircuitDiagramProps) {
  const safeDepth = Math.max(1, Math.min(6, depth));
  const blockWidth = reupload ? 195 : 145;
  const startX = reupload ? 60 : 120;
  const totalWidth = startX + safeDepth * blockWidth + 75;
  const y0 = 38;
  const y1 = 92;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 overflow-x-auto">
      <div className="text-xs text-slate-400 mb-2 flex items-center justify-between">
        <span>2-Qubit Variational Circuit (live angles in radians)</span>
        <span className="font-mono text-violet-300">
          L={safeDepth}, {reupload ? 'Data Re-uploading ON' : 'Single Encoding'}
        </span>
      </div>
      <svg
        width={totalWidth}
        height={130}
        viewBox={`0 0 ${totalWidth} 130`}
        className="block"
        role="img"
        aria-label="2-qubit variational quantum circuit diagram"
      >
        {/* Qubit labels */}
        <text x={8} y={y0 + 4} fill="#94a3b8" fontSize={11} fontFamily="monospace">
          q₀ |0⟩
        </text>
        <text x={8} y={y1 + 4} fill="#94a3b8" fontSize={11} fontFamily="monospace">
          q₁ |0⟩
        </text>

        {/* Horizontal wires */}
        <line
          x1={52}
          y1={y0}
          x2={totalWidth - 20}
          y2={y0}
          stroke="#475569"
          strokeWidth={1.5}
        />
        <line
          x1={52}
          y1={y1}
          x2={totalWidth - 20}
          y2={y1}
          stroke="#475569"
          strokeWidth={1.5}
        />

        {/* Initial encoding if not reuploading */}
        {!reupload && (
          <g>
            <rect
              x={62}
              y={y0 - 14}
              width={46}
              height={28}
              rx={5}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={1.4}
            />
            <text
              x={85}
              y={y0 + 4}
              textAnchor="middle"
              fill="#7dd3fc"
              fontSize={10}
              fontFamily="monospace"
            >
              RY(x₁)
            </text>
            <rect
              x={62}
              y={y1 - 14}
              width={46}
              height={28}
              rx={5}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={1.4}
            />
            <text
              x={85}
              y={y1 + 4}
              textAnchor="middle"
              fill="#7dd3fc"
              fontSize={10}
              fontFamily="monospace"
            >
              RY(x₂)
            </text>
          </g>
        )}

        {/* Variational layers */}
        {Array.from({ length: safeDepth }, (_, l) => {
          const lx = startX + l * blockWidth;
          const base = l * PARAMS_PER_LAYER;
          const th0 = (params[base] ?? 0).toFixed(2);
          const th1 = (params[base + 1] ?? 0).toFixed(2);
          const th2 = (params[base + 2] ?? 0).toFixed(2);
          const th3 = (params[base + 3] ?? 0).toFixed(2);
          const offset = reupload ? 52 : 0;
          const cnotX = lx + offset + 114;

          return (
            <g key={l}>
              {reupload && (
                <g>
                  <rect
                    x={lx}
                    y={y0 - 14}
                    width={46}
                    height={28}
                    rx={5}
                    fill="#0f172a"
                    stroke="#38bdf8"
                    strokeWidth={1.3}
                  />
                  <text
                    x={lx + 23}
                    y={y0 + 4}
                    textAnchor="middle"
                    fill="#7dd3fc"
                    fontSize={10}
                    fontFamily="monospace"
                  >
                    RY(x₁)
                  </text>
                  <rect
                    x={lx}
                    y={y1 - 14}
                    width={46}
                    height={28}
                    rx={5}
                    fill="#0f172a"
                    stroke="#38bdf8"
                    strokeWidth={1.3}
                  />
                  <text
                    x={lx + 23}
                    y={y1 + 4}
                    textAnchor="middle"
                    fill="#7dd3fc"
                    fontSize={10}
                    fontFamily="monospace"
                  >
                    RY(x₂)
                  </text>
                </g>
              )}

              {/* RY & RZ on q0 */}
              <rect
                x={lx + offset}
                y={y0 - 15}
                width={48}
                height={30}
                rx={5}
                fill="#1e1b4b"
                stroke="#a78bfa"
                strokeWidth={1.3}
              />
              <text
                x={lx + offset + 24}
                y={y0 - 2}
                textAnchor="middle"
                fill="#ddd6fe"
                fontSize={9}
                fontFamily="monospace"
              >
                RY
              </text>
              <text
                x={lx + offset + 24}
                y={y0 + 10}
                textAnchor="middle"
                fill="#22d3ee"
                fontSize={9}
                fontFamily="monospace"
              >
                {th0}
              </text>

              <rect
                x={lx + offset + 54}
                y={y0 - 15}
                width={48}
                height={30}
                rx={5}
                fill="#1e1b4b"
                stroke="#a78bfa"
                strokeWidth={1.3}
              />
              <text
                x={lx + offset + 78}
                y={y0 - 2}
                textAnchor="middle"
                fill="#ddd6fe"
                fontSize={9}
                fontFamily="monospace"
              >
                RZ
              </text>
              <text
                x={lx + offset + 78}
                y={y0 + 10}
                textAnchor="middle"
                fill="#22d3ee"
                fontSize={9}
                fontFamily="monospace"
              >
                {th1}
              </text>

              {/* RY & RZ on q1 */}
              <rect
                x={lx + offset}
                y={y1 - 15}
                width={48}
                height={30}
                rx={5}
                fill="#1e1b4b"
                stroke="#a78bfa"
                strokeWidth={1.3}
              />
              <text
                x={lx + offset + 24}
                y={y1 - 2}
                textAnchor="middle"
                fill="#ddd6fe"
                fontSize={9}
                fontFamily="monospace"
              >
                RY
              </text>
              <text
                x={lx + offset + 24}
                y={y1 + 10}
                textAnchor="middle"
                fill="#22d3ee"
                fontSize={9}
                fontFamily="monospace"
              >
                {th2}
              </text>

              <rect
                x={lx + offset + 54}
                y={y1 - 15}
                width={48}
                height={30}
                rx={5}
                fill="#1e1b4b"
                stroke="#a78bfa"
                strokeWidth={1.3}
              />
              <text
                x={lx + offset + 78}
                y={y1 - 2}
                textAnchor="middle"
                fill="#ddd6fe"
                fontSize={9}
                fontFamily="monospace"
              >
                RZ
              </text>
              <text
                x={lx + offset + 78}
                y={y1 + 10}
                textAnchor="middle"
                fill="#22d3ee"
                fontSize={9}
                fontFamily="monospace"
              >
                {th3}
              </text>

              {/* CNOT(0, 1) */}
              <line
                x1={cnotX}
                y1={y0}
                x2={cnotX}
                y2={y1 + 8}
                stroke="#e2e8f0"
                strokeWidth={1.5}
              />
              <circle cx={cnotX} cy={y0} r={4} fill="#e2e8f0" />
              <circle
                cx={cnotX}
                cy={y1}
                r={8}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={1.5}
              />
              <line
                x1={cnotX - 5}
                y1={y1}
                x2={cnotX + 5}
                y2={y1}
                stroke="#e2e8f0"
                strokeWidth={1.5}
              />
            </g>
          );
        })}

        {/* Measurement on q0 */}
        <g transform={`translate(${totalWidth - 62}, ${y0 - 15})`}>
          <rect
            width={44}
            height={30}
            rx={5}
            fill="#0f172a"
            stroke="#2dd4bf"
            strokeWidth={1.5}
          />
          <text
            x={22}
            y={19}
            textAnchor="middle"
            fill="#5eead4"
            fontSize={11}
            fontFamily="monospace"
          >
            ⟨Z₀⟩
          </text>
        </g>
      </svg>
    </div>
  );
}
