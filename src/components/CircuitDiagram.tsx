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
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs p-4 overflow-x-auto">
      <div className="text-xs text-slate-500 mb-2 flex items-center justify-between">
        <span className="font-medium text-slate-700">
          2-Qubit Variational Circuit (live angles in radians)
        </span>
        <span className="font-mono text-blue-700 font-medium">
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
        <text x={8} y={y0 + 4} fill="#334155" fontSize={11} fontFamily="monospace">
          q₀ |0⟩
        </text>
        <text x={8} y={y1 + 4} fill="#334155" fontSize={11} fontFamily="monospace">
          q₁ |0⟩
        </text>

        <line
          x1={52}
          y1={y0}
          x2={totalWidth - 20}
          y2={y0}
          stroke="#94a3b8"
          strokeWidth={1.5}
        />
        <line
          x1={52}
          y1={y1}
          x2={totalWidth - 20}
          y2={y1}
          stroke="#94a3b8"
          strokeWidth={1.5}
        />

        {!reupload && (
          <g>
            <rect
              x={62}
              y={y0 - 14}
              width={46}
              height={28}
              rx={6}
              fill="#eff6ff"
              stroke="#2563eb"
              strokeWidth={1.5}
            />
            <text
              x={85}
              y={y0 + 4}
              textAnchor="middle"
              fill="#1d4ed8"
              fontSize={10}
              fontFamily="monospace"
              fontWeight={600}
            >
              RY(x₁)
            </text>
            <rect
              x={62}
              y={y1 - 14}
              width={46}
              height={28}
              rx={6}
              fill="#eff6ff"
              stroke="#2563eb"
              strokeWidth={1.5}
            />
            <text
              x={85}
              y={y1 + 4}
              textAnchor="middle"
              fill="#1d4ed8"
              fontSize={10}
              fontFamily="monospace"
              fontWeight={600}
            >
              RY(x₂)
            </text>
          </g>
        )}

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
                    rx={6}
                    fill="#eff6ff"
                    stroke="#2563eb"
                    strokeWidth={1.4}
                  />
                  <text
                    x={lx + 23}
                    y={y0 + 4}
                    textAnchor="middle"
                    fill="#1d4ed8"
                    fontSize={10}
                    fontFamily="monospace"
                    fontWeight={600}
                  >
                    RY(x₁)
                  </text>
                  <rect
                    x={lx}
                    y={y1 - 14}
                    width={46}
                    height={28}
                    rx={6}
                    fill="#eff6ff"
                    stroke="#2563eb"
                    strokeWidth={1.4}
                  />
                  <text
                    x={lx + 23}
                    y={y1 + 4}
                    textAnchor="middle"
                    fill="#1d4ed8"
                    fontSize={10}
                    fontFamily="monospace"
                    fontWeight={600}
                  >
                    RY(x₂)
                  </text>
                </g>
              )}

              <rect
                x={lx + offset}
                y={y0 - 15}
                width={48}
                height={30}
                rx={6}
                fill="#1d4ed8"
              />
              <text
                x={lx + offset + 24}
                y={y0 - 2}
                textAnchor="middle"
                fill="#dbeafe"
                fontSize={9}
                fontFamily="monospace"
              >
                RY
              </text>
              <text
                x={lx + offset + 24}
                y={y0 + 10}
                textAnchor="middle"
                fill="#ffffff"
                fontSize={9}
                fontFamily="monospace"
                fontWeight={600}
              >
                {th0}
              </text>

              <rect
                x={lx + offset + 54}
                y={y0 - 15}
                width={48}
                height={30}
                rx={6}
                fill="#1e40af"
              />
              <text
                x={lx + offset + 78}
                y={y0 - 2}
                textAnchor="middle"
                fill="#dbeafe"
                fontSize={9}
                fontFamily="monospace"
              >
                RZ
              </text>
              <text
                x={lx + offset + 78}
                y={y0 + 10}
                textAnchor="middle"
                fill="#ffffff"
                fontSize={9}
                fontFamily="monospace"
                fontWeight={600}
              >
                {th1}
              </text>

              <rect
                x={lx + offset}
                y={y1 - 15}
                width={48}
                height={30}
                rx={6}
                fill="#1d4ed8"
              />
              <text
                x={lx + offset + 24}
                y={y1 - 2}
                textAnchor="middle"
                fill="#dbeafe"
                fontSize={9}
                fontFamily="monospace"
              >
                RY
              </text>
              <text
                x={lx + offset + 24}
                y={y1 + 10}
                textAnchor="middle"
                fill="#ffffff"
                fontSize={9}
                fontFamily="monospace"
                fontWeight={600}
              >
                {th2}
              </text>

              <rect
                x={lx + offset + 54}
                y={y1 - 15}
                width={48}
                height={30}
                rx={6}
                fill="#1e40af"
              />
              <text
                x={lx + offset + 78}
                y={y1 - 2}
                textAnchor="middle"
                fill="#dbeafe"
                fontSize={9}
                fontFamily="monospace"
              >
                RZ
              </text>
              <text
                x={lx + offset + 78}
                y={y1 + 10}
                textAnchor="middle"
                fill="#ffffff"
                fontSize={9}
                fontFamily="monospace"
                fontWeight={600}
              >
                {th3}
              </text>

              <line
                x1={cnotX}
                y1={y0}
                x2={cnotX}
                y2={y1 + 8}
                stroke="#0f172a"
                strokeWidth={1.6}
              />
              <circle cx={cnotX} cy={y0} r={4} fill="#0f172a" />
              <circle
                cx={cnotX}
                cy={y1}
                r={8}
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth={1.6}
              />
              <line
                x1={cnotX - 5}
                y1={y1}
                x2={cnotX + 5}
                y2={y1}
                stroke="#0f172a"
                strokeWidth={1.6}
              />
              <line
                x1={cnotX}
                y1={y1 - 5}
                x2={cnotX}
                y2={y1 + 5}
                stroke="#0f172a"
                strokeWidth={1.6}
              />
            </g>
          );
        })}

        <g transform={`translate(${totalWidth - 62}, ${y0 - 15})`}>
          <rect
            width={44}
            height={30}
            rx={6}
            fill="#0284c7"
          />
          <text
            x={22}
            y={19}
            textAnchor="middle"
            fill="#ffffff"
            fontSize={11}
            fontFamily="monospace"
            fontWeight={600}
          >
            ⟨Z₀⟩
          </text>
        </g>
      </svg>
    </div>
  );
}
