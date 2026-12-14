import { useMemo } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import type { LabeledPoint } from '../ml/datasets';
import type { Point2D } from '../ml/svm';
import { PlotlyChart } from './PlotlyChart';

/**
 * Consistent class colors across the entire application:
 * Class -1: Warm Coral (#e11d48)
 * Class +1: Solid Ocean Blue (#0284c7)
 */
export const CLASS_NEG_COLOR = '#e11d48';
export const CLASS_POS_COLOR = '#0284c7';

interface DecisionBoundaryPlotProps {
  title: string;
  train: readonly LabeledPoint[];
  test: readonly LabeledPoint[];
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
          [0, 'rgba(225, 29, 72, 0.22)'],
          [0.5, 'rgba(248, 250, 252, 0.45)'],
          [1, 'rgba(2, 132, 199, 0.22)'],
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
          color: '#0f172a',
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
          line: { color: '#ffffff', width: 1 },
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
          line: { color: '#ffffff', width: 1 },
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
          line: { color: CLASS_NEG_COLOR, width: 1.8 },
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
          line: { color: CLASS_POS_COLOR, width: 1.8 },
        },
      },
    ];

    const chartLayout: Partial<Layout> = {
      title: {
        text: title,
        font: { color: '#0f172a', size: 13 },
      },
      paper_bgcolor: '#ffffff',
      plot_bgcolor: '#f8fafc',
      margin: { l: 42, r: 16, t: 38, b: 38 },
      xaxis: {
        title: { text: 'x₁ (scaled)', font: { color: '#475569', size: 11 } },
        tickfont: { color: '#64748b', size: 10 },
        gridcolor: '#e2e8f0',
        zerolinecolor: '#cbd5e1',
        range: [x0Min, x0Max],
      },
      yaxis: {
        title: { text: 'x₂ (scaled)', font: { color: '#475569', size: 11 } },
        tickfont: { color: '#64748b', size: 10 },
        gridcolor: '#e2e8f0',
        zerolinecolor: '#cbd5e1',
        range: [x1Min, x1Max],
      },
      legend: {
        orientation: 'h',
        y: -0.22,
        x: 0.5,
        xanchor: 'center',
        font: { color: '#334155', size: 10 },
      },
    };

    return { data: traces, layout: chartLayout };
  }, [title, train, test, scoreGrid, gridResolution]);

  return <PlotlyChart data={data} layout={layout} className={className} />;
}
