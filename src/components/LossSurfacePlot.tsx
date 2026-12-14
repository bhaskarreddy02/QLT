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
        colorscale: 'Viridis',
        colorbar: {
          title: { text: 'MSE', font: { color: '#cbd5e1', size: 10 } },
          tickfont: { color: '#94a3b8', size: 9 },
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
        line: { color: '#f8fafc', width: 2 },
        marker: { color: '#f8fafc', size: 4 },
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Current θ',
        x: [currA],
        y: [currB],
        marker: {
          color: '#22d3ee',
          size: 10,
          line: { color: '#0f172a', width: 1.5 },
        },
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'minimum of this 2D slice',
        x: [minA],
        y: [minB],
        marker: {
          color: '#fb7185',
          symbol: 'star',
          size: 12,
          line: { color: '#fff', width: 1 },
        },
      },
    ];

    const chartLayout: Partial<Layout> = {
      title: {
        text: `2D Loss Slice (θ${paramIdxA} vs θ${paramIdxB})`,
        font: { color: '#e2e8f0', size: 13 },
      },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: '#090d16',
      margin: { l: 44, r: 16, t: 36, b: 42 },
      xaxis: {
        title: { text: `θ${paramIdxA} (rad)`, font: { color: '#94a3b8', size: 10 } },
        tickfont: { color: '#94a3b8', size: 9 },
        range: [-Math.PI, Math.PI],
      },
      yaxis: {
        title: { text: `θ${paramIdxB} (rad)`, font: { color: '#94a3b8', size: 10 } },
        tickfont: { color: '#94a3b8', size: 9 },
        range: [-Math.PI, Math.PI],
      },
      legend: {
        orientation: 'h',
        y: -0.24,
        x: 0.5,
        xanchor: 'center',
        font: { color: '#cbd5e1', size: 9 },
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
      <p className="text-[11px] text-slate-400 text-center">
        Red star marks the{' '}
        <strong className="text-rose-300">minimum of this 2D slice</strong> (MSE{' '}
        {sliceMinInfo.minLoss.toFixed(3)}), not the global minimum across all
        parameters.
      </p>
    </div>
  );
}
