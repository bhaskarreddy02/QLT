import { useMemo } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import type { LabeledPoint } from '../ml/datasets';
import type { Point2D } from '../ml/svm';
import { PlotlyChart } from './PlotlyChart';

/**
 * Consistent class colors across the entire application:
 * Class -1: Coral (#fb7185)
 * Class +1: Teal (#2dd4bf)
 */
export const CLASS_NEG_COLOR = '#fb7185';
export const CLASS_POS_COLOR = '#2dd4bf';

interface DecisionBoundaryPlotProps {
  title: string;
  train: readonly LabeledPoint[];
  test: readonly LabeledPoint[];
  /** Evaluates decision scores for a batch of 2D grid points. */
  scoreGrid: (gridPoints: readonly Point2D[]) => number[];
  gridResolution?: number;
  className?: string;
}

export function DecisionBoundaryPlot({
  title,
  train,
  test,
  scoreGrid,
  gridResolution = 42,
  className = 'w-full h-80',
}: DecisionBoundaryPlotProps) {
  const { data, layout } = useMemo(() => {
    const allPts = [...train, ...test];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of allPts) {
      if (p.x[0] < minX) minX = p.x[0];
      if (p.x[0] > maxX) maxX = p.x[0];
      if (p.x[1] < minY) minY = p.x[1];
      if (p.x[1] > maxY) maxY = p.x[1];
    }
    const padX = Math.max(0.35, (maxX - minX) * 0.12);
    const padY = Math.max(0.35, (maxY - minY) * 0.12);
    const x0Min = minX - padX;
    const x0Max = maxX + padX;
    const x1Min = minY - padY;
    const x1Max = maxY + padY;

    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < gridResolution; i++) {
      xs.push(x0Min + ((x0Max - x0Min) * i) / (gridResolution - 1));
      ys.push(x1Min + ((x1Max - x1Min) * i) / (gridResolution - 1));
    }

    const gridPoints: Point2D[] = [];
    for (let iy = 0; iy < gridResolution; iy++) {
      for (let ix = 0; ix < gridResolution; ix++) {
        gridPoints.push([xs[ix]!, ys[iy]!]);
      }
    }

    const flatScores = scoreGrid(gridPoints);
    const zMatrix: number[][] = [];
    let maxAbs = 0.01;
    for (let iy = 0; iy < gridResolution; iy++) {
      const row: number[] = [];
      for (let ix = 0; ix < gridResolution; ix++) {
        const val = flatScores[iy * gridResolution + ix] ?? 0;
        if (Math.abs(val) > maxAbs) maxAbs = Math.abs(val);
        row.push(val);
      }
      zMatrix.push(row);
    }

    const trainNeg = train.filter((p) => p.y === -1);
    const trainPos = train.filter((p) => p.y === 1);
    const testNeg = test.filter((p) => p.y === -1);
    const testPos = test.filter((p) => p.y === 1);

    const traces: Data[] = [
      {
        type: 'contour',
        x: xs,
        y: ys,
        z: zMatrix,
        zmin: -maxAbs,
        zmax: maxAbs,
        colorscale: [
          [0, 'rgba(251, 113, 133, 0.38)'],
          [0.5, 'rgba(15, 23, 42, 0.15)'],
          [1, 'rgba(45, 212, 191, 0.38)'],
        ],
        contours: {
          coloring: 'heatmap',
          showlines: false,
        },
        showscale: false,
        hoverinfo: 'skip',
      },
      {
        type: 'contour',
        x: xs,
        y: ys,
        z: zMatrix,
        contours: {
          start: 0,
          end: 0,
          size: 1,
          coloring: 'none',
        },
        line: {
          color: '#e2e8f0',
          width: 2,
          dash: 'solid',
        },
        showscale: false,
        hoverinfo: 'skip',
        name: 'Boundary',
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Train (-1)',
        x: trainNeg.map((p) => p.x[0]),
        y: trainNeg.map((p) => p.x[1]),
        marker: {
          color: CLASS_NEG_COLOR,
          size: 7,
          line: { color: '#0f172a', width: 1 },
        },
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Train (+1)',
        x: trainPos.map((p) => p.x[0]),
        y: trainPos.map((p) => p.x[1]),
        marker: {
          color: CLASS_POS_COLOR,
          size: 7,
          line: { color: '#0f172a', width: 1 },
        },
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Test (-1)',
        x: testNeg.map((p) => p.x[0]),
        y: testNeg.map((p) => p.x[1]),
        marker: {
          color: CLASS_NEG_COLOR,
          symbol: 'diamond-open',
          size: 8,
          line: { color: CLASS_NEG_COLOR, width: 1.5 },
        },
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Test (+1)',
        x: testPos.map((p) => p.x[0]),
        y: testPos.map((p) => p.x[1]),
        marker: {
          color: CLASS_POS_COLOR,
          symbol: 'diamond-open',
          size: 8,
          line: { color: CLASS_POS_COLOR, width: 1.5 },
        },
      },
    ];

    const chartLayout: Partial<Layout> = {
      title: {
        text: title,
        font: { color: '#e2e8f0', size: 13 },
      },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: '#090d16',
      margin: { l: 42, r: 16, t: 38, b: 38 },
      xaxis: {
        title: { text: 'x₁ (scaled)', font: { color: '#94a3b8', size: 11 } },
        tickfont: { color: '#94a3b8', size: 10 },
        gridcolor: '#1e293b',
        zerolinecolor: '#334155',
        range: [x0Min, x0Max],
      },
      yaxis: {
        title: { text: 'x₂ (scaled)', font: { color: '#94a3b8', size: 11 } },
        tickfont: { color: '#94a3b8', size: 10 },
        gridcolor: '#1e293b',
        zerolinecolor: '#334155',
        range: [x1Min, x1Max],
      },
      legend: {
        orientation: 'h',
        y: -0.22,
        x: 0.5,
        xanchor: 'center',
        font: { color: '#cbd5e1', size: 10 },
      },
    };

    return { data: traces, layout: chartLayout };
  }, [title, train, test, scoreGrid, gridResolution]);

  return <PlotlyChart data={data} layout={layout} className={className} />;
}
