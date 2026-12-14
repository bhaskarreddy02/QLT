import { useEffect, useMemo, useRef, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { Play } from 'lucide-react';
import {
  type ExpectationObservable,
  type FeatureMapConfig,
  OBSERVABLE_LABELS,
  computeStateObservables,
  encodeFeatureMap,
} from '../quantum/kernel';
import type { LabeledPoint } from '../ml/datasets';
import { CLASS_NEG_COLOR, CLASS_POS_COLOR } from './DecisionBoundaryPlot';
import { PlotlyChart } from './PlotlyChart';

const ALL_OBSERVABLES: readonly ExpectationObservable[] = [
  'Z0',
  'Z1',
  'X0',
  'X1',
  'Z0Z1',
  'X0X1',
];

interface Quantum3DProjectionProps {
  points: readonly LabeledPoint[];
  featureMap: FeatureMapConfig;
}

export function Quantum3DProjection({
  points,
  featureMap,
}: Quantum3DProjectionProps) {
  const [axisX, setAxisX] = useState<ExpectationObservable>('Z0');
  const [axisY, setAxisY] = useState<ExpectationObservable>('Z1');
  const [axisZ, setAxisZ] = useState<ExpectationObservable>('Z0Z1');
  const [animProgress, setAnimProgress] = useState<number>(1);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const trigger2Dto3D = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    setAnimProgress(0);
    const start = performance.now();
    const durationMs = 900;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Smoothstep easing
      const eased = t * t * (3 - 2 * t);
      setAnimProgress(eased);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const embedded = useMemo(() => {
    return points.map((p) => {
      const sv = encodeFeatureMap(p.x, featureMap);
      return {
        y: p.y,
        obs: computeStateObservables(sv),
      };
    });
  }, [points, featureMap]);

  const { data, layout } = useMemo(() => {
    const neg = embedded.filter((e) => e.y === -1);
    const pos = embedded.filter((e) => e.y === 1);

    const traces: Data[] = [
      {
        type: 'scatter3d',
        mode: 'markers',
        name: 'Class -1',
        x: neg.map((e) => e.obs[axisX]),
        y: neg.map((e) => e.obs[axisY]),
        z: neg.map((e) => e.obs[axisZ] * animProgress),
        marker: {
          color: CLASS_NEG_COLOR,
          size: 4.5,
          opacity: 0.9,
        },
      },
      {
        type: 'scatter3d',
        mode: 'markers',
        name: 'Class +1',
        x: pos.map((e) => e.obs[axisX]),
        y: pos.map((e) => e.obs[axisY]),
        z: pos.map((e) => e.obs[axisZ] * animProgress),
        marker: {
          color: CLASS_POS_COLOR,
          size: 4.5,
          opacity: 0.9,
        },
      },
    ];

    const chartLayout: Partial<Layout> = {
      title: {
        text: '3D Expectation-Value Projection',
        font: { color: '#e2e8f0', size: 13 },
      },
      paper_bgcolor: 'rgba(0,0,0,0)',
      margin: { l: 0, r: 0, t: 36, b: 0 },
      scene: {
        bgcolor: '#090d16',
        xaxis: {
          title: { text: OBSERVABLE_LABELS[axisX], font: { color: '#cbd5e1', size: 11 } },
          range: [-1.05, 1.05],
          gridcolor: '#1e293b',
          tickfont: { color: '#94a3b8', size: 9 },
        },
        yaxis: {
          title: { text: OBSERVABLE_LABELS[axisY], font: { color: '#cbd5e1', size: 11 } },
          range: [-1.05, 1.05],
          gridcolor: '#1e293b',
          tickfont: { color: '#94a3b8', size: 9 },
        },
        zaxis: {
          title: { text: OBSERVABLE_LABELS[axisZ], font: { color: '#cbd5e1', size: 11 } },
          range: [-1.05, 1.05],
          gridcolor: '#1e293b',
          tickfont: { color: '#94a3b8', size: 9 },
        },
      },
      legend: {
        orientation: 'h',
        y: 0.02,
        x: 0.5,
        xanchor: 'center',
        font: { color: '#cbd5e1', size: 10 },
      },
    };

    return { data: traces, layout: chartLayout };
  }, [embedded, axisX, axisY, axisZ, animProgress]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {([
            ['X', axisX, setAxisX],
            ['Y', axisY, setAxisY],
            ['Z', axisZ, setAxisZ],
          ] as const).map(([label, value, setter]) => (
            <label key={label} className="flex items-center gap-1.5">
              <span className="text-slate-400">{label}:</span>
              <select
                value={value}
                onChange={(e) => setter(e.target.value as ExpectationObservable)}
                className="rounded bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100"
              >
                {ALL_OBSERVABLES.map((obs) => (
                  <option key={obs} value={obs}>
                    {OBSERVABLE_LABELS[obs]}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={trigger2Dto3D}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 hover:bg-violet-500/25 px-2.5 py-1 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
        >
          <Play className="w-3 h-3" />
          Animate 2D → 3D
        </button>
      </div>

      <PlotlyChart data={data} layout={layout} className="w-full h-72" />

      <p className="text-[11px] text-slate-400 italic text-center">
        Note: This is a 3D projection of the quantum state, not the full Hilbert space.
      </p>
    </div>
  );
}
