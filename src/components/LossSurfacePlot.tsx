import { useMemo } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import type { LabeledPoint } from '../ml/datasets';
import { type VQCConfig, computeVqcMseLoss } from '../quantum/vqc';
import { PlotlyChart } from './PlotlyChart';

interface LossSurfacePlotProps {
  dataset: readonly LabeledPoint[];
  params: readonly number[];
  config: VQCConfig;
  paramIdxA: number;
  paramIdxB: number;
  trajectory: readonly (readonly number[])[];
}

export function LossSurfacePlot({
  dataset,
  params,
  config,
  paramIdxA,
  paramIdxB,
  trajectory,
}: LossSurfacePlotProps) {
  const { data, layout, sliceMinInfo } = useMemo(() => {
    const gridN = 21;
    const axisVals: number[] = [];
    for (let i = 0; i < gridN; i++) {
      axisVals.push(-Math.PI + (2 * Math.PI * i) / (gridN - 1));
    }

    const work = new Float64Array(params);
    const zMatrix: number[][] = [];
    let minLoss = Infinity;
    let minA = 0;
    let minB = 0;

    for (let iy = 0; iy < gridN; iy++) {
      const row: number[] = [];
      const valB = axisVals[iy]!;
      for (let ix = 0; ix < gridN; ix++) {
        const valA = axisVals[ix]!;
        work[paramIdxA] = valA;
        work[paramIdxB] = valB;
        const loss = computeVqcMseLoss(dataset, work, config);
        row.push(loss);
        if (loss < minLoss) {
          minLoss = loss;
          minA = valA;
          minB = valB;
        }
      }
      zMatrix.push(row);
    }

    const pathA = trajectory.map((p) => p[paramIdxA] ?? 0);
    const pathB = trajectory.map((p) => p[paramIdxB] ?? 0);
    const currA = params[paramIdxA] ?? 0;
    const currB = params[paramIdxB] ?? 0;

    const traces: Data[] = [
      {
        type: 'heatmap',
        x: axisVals,
        y: axisVals,
        z: zMatrix,
        colorscale: [
          [0, '#eff6ff'],
          [0.35, '#93c5fd'],
          [0.7, '#2563eb'],
          [1, '#1e3a8a'],
        ],
        colorbar: {
          title: { text: 'MSE', font: { color: '#334155', size: 10 } },
          tickfont: { color: '#475569', size: 9 },
          thickness: 12,
        },
        hovertemplate: 'θₐ=%{x:.2f}, θ_b=%{y:.2f}<br>MSE=%{z:.3f}<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Path',
        x: pathA,
        y: pathB,
        line: { color: '#0f172a', width: 2 },
        marker: { color: '#0f172a', size: 4 },
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Current θ',
        x: [currA],
        y: [currB],
        marker: {
          color: '#f59e0b',
          size: 10,
          line: { color: '#ffffff', width: 1.5 },
        },
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'minimum of this 2D slice',
        x: [minA],
        y: [minB],
        marker: {
          color: '#e11d48',
          symbol: 'star',
          size: 12,
          line: { color: '#ffffff', width: 1 },
        },
      },
    ];

    const chartLayout: Partial<Layout> = {
      title: {
        text: `2D Loss Slice (θ${paramIdxA} vs θ${paramIdxB})`,
        font: { color: '#0f172a', size: 13 },
      },
      paper_bgcolor: '#ffffff',
      plot_bgcolor: '#f8fafc',
      margin: { l: 44, r: 16, t: 36, b: 42 },
      xaxis: {
        title: { text: `θ${paramIdxA} (rad)`, font: { color: '#475569', size: 10 } },
        tickfont: { color: '#64748b', size: 9 },
        range: [-Math.PI, Math.PI],
      },
      yaxis: {
        title: { text: `θ${paramIdxB} (rad)`, font: { color: '#475569', size: 10 } },
        tickfont: { color: '#64748b', size: 9 },
        range: [-Math.PI, Math.PI],
      },
      legend: {
        orientation: 'h',
        y: -0.24,
        x: 0.5,
        xanchor: 'center',
        font: { color: '#334155', size: 9 },
      },
    };

    return {
      data: traces,
      layout: chartLayout,
      sliceMinInfo: { minLoss, minA, minB },
    };
  }, [dataset, params, config, paramIdxA, paramIdxB, trajectory]);

  return (
    <div className="space-y-1.5">
      <PlotlyChart data={data} layout={layout} className="w-full h-72" />
      <p className="text-[11px] text-slate-600 text-center">
        Red star marks the{' '}
        <strong className="text-rose-600">minimum of this 2D slice</strong> (MSE{' '}
        {sliceMinInfo.minLoss.toFixed(3)}), not the global minimum across all
        parameters.
      </p>
    </div>
  );
}
