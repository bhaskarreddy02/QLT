import { useMemo } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { PlotlyChart } from './PlotlyChart';

interface KernelHeatmapProps {
  /** Training Gram matrix K[i][j] in the original training order. */
  gramMatrix: readonly (readonly number[])[];
  /** Training labels (-1 or +1) corresponding to each row/column. */
  labels: readonly (-1 | 1)[];
  title?: string;
}

export function KernelHeatmap({
  gramMatrix,
  labels,
  title = 'Quantum Kernel Matrix (sorted by class)',
}: KernelHeatmapProps) {
  const { data, layout } = useMemo(() => {
    const negIndices: number[] = [];
    const posIndices: number[] = [];
    for (let i = 0; i < labels.length; i++) {
      if (labels[i] === -1) negIndices.push(i);
      else posIndices.push(i);
    }
    const order = [...negIndices, ...posIndices];
    const n = order.length;

    const sortedZ: number[][] = Array.from({ length: n }, (_, ri) => {
      const origI = order[ri]!;
      const row = gramMatrix[origI]!;
      return order.map((origJ) => row[origJ] ?? 0);
    });

    const splitBoundary = negIndices.length - 0.5;

    const traces: Data[] = [
      {
        type: 'heatmap',
        z: sortedZ,
        zmin: 0,
        zmax: 1,
        colorscale: [
          [0, '#090d16'],
          [0.35, '#1e1b4b'],
          [0.7, '#7c3aed'],
          [1, '#22d3ee'],
        ],
        colorbar: {
          title: { text: 'K(x, x′)', font: { color: '#cbd5e1', size: 11 } },
          tickfont: { color: '#94a3b8', size: 10 },
          thickness: 12,
        },
        hovertemplate: 'i=%{y}, j=%{x}<br>K=%{z:.3f}<extra></extra>',
      },
    ];

    const shapes =
      negIndices.length > 0 && posIndices.length > 0
        ? [
            {
              type: 'line',
              x0: splitBoundary,
              x1: splitBoundary,
              y0: -0.5,
              y1: n - 0.5,
              line: { color: '#f8fafc', width: 1.5, dash: 'dash' },
            },
            {
              type: 'line',
              x0: -0.5,
              x1: n - 0.5,
              y0: splitBoundary,
              y1: splitBoundary,
              line: { color: '#f8fafc', width: 1.5, dash: 'dash' },
            },
          ]
        : [];

    const chartLayout: Partial<Layout> = {
      title: {
        text: title,
        font: { color: '#e2e8f0', size: 13 },
      },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: '#090d16',
      margin: { l: 46, r: 24, t: 38, b: 42 },
      xaxis: {
        title: {
          text: `Sample index (0..${negIndices.length - 1}: -1, ${negIndices.length}..${n - 1}: +1)`,
          font: { color: '#94a3b8', size: 10 },
        },
        tickfont: { color: '#94a3b8', size: 10 },
      },
      yaxis: {
        autorange: 'reversed',
        tickfont: { color: '#94a3b8', size: 10 },
      },
      shapes,
    };

    return { data: traces, layout: chartLayout };
  }, [gramMatrix, labels, title]);

  return <PlotlyChart data={data} layout={layout} className="w-full h-80" />;
}
