'use client';

import { useEffect, useRef } from 'react';

// Chart.js (tree-shaken, canvas) — loaded with dynamic import() only on screens that show a chart.
// Chosen over Recharts (~3× larger, SVG-heavy) and hand-rolled SVG (axes, tooltips, a11y to rebuild):
// small, no React peer constraints, good defaults, works RTL. Each chart also renders a
// visually-hidden data table for screen readers.

export type ChartDatum = { label: string; value: number; color?: string };

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function SimpleChart({
  type,
  data,
  title,
  height = 220,
  valueFormat = (v) => String(v),
}: {
  type: 'bar' | 'doughnut';
  data: ChartDatum[];
  title: string;
  height?: number;
  valueFormat?: (value: number) => string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let destroyed = false;
    let chart: { destroy: () => void } | undefined;
    void (async () => {
      const {
        Chart,
        BarController,
        BarElement,
        CategoryScale,
        LinearScale,
        DoughnutController,
        ArcElement,
        Tooltip,
        Legend,
      } = await import('chart.js');
      if (destroyed || !canvasRef.current) return;
      Chart.register(
        BarController,
        BarElement,
        CategoryScale,
        LinearScale,
        DoughnutController,
        ArcElement,
        Tooltip,
        Legend,
      );
      const rtl = document.documentElement.dir === 'rtl';
      const muted = cssVar('--muted');
      const border = cssVar('--border');
      const primary = cssVar('--primary');
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      chart = new Chart(canvasRef.current, {
        type,
        data: {
          labels: data.map((d) => d.label),
          datasets: [
            {
              data: data.map((d) => d.value),
              backgroundColor: data.map((d) => d.color ?? primary),
              borderRadius: type === 'bar' ? 6 : 0,
              borderWidth: type === 'doughnut' ? 2 : 0,
              borderColor: cssVar('--surface'),
              maxBarThickness: 40,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: reduced ? false : { duration: 250 },
          locale: 'en-PK',
          plugins: {
            legend: {
              display: type === 'doughnut',
              position: 'bottom',
              rtl,
              labels: { color: muted, boxWidth: 10, boxHeight: 10, usePointStyle: true },
            },
            tooltip: {
              rtl,
              callbacks: { label: (ctx: { raw: unknown }) => ` ${valueFormat(Number(ctx.raw))}` },
            },
          },
          scales:
            type === 'bar'
              ? {
                  x: {
                    reverse: rtl,
                    grid: { display: false },
                    ticks: { color: muted },
                    border: { color: border },
                  },
                  y: {
                    beginAtZero: true,
                    position: rtl ? 'right' : 'left',
                    grid: { color: border },
                    border: { display: false },
                    ticks: { color: muted, precision: 0 },
                  },
                }
              : undefined,
          cutout: type === 'doughnut' ? '68%' : undefined,
        },
      } as never);
    })();
    return () => {
      destroyed = true;
      chart?.destroy();
    };
  }, [type, data, valueFormat]);

  return (
    <figure className="m-0">
      <div style={{ height }} className="relative">
        <canvas ref={canvasRef} role="img" aria-label={title} />
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{valueFormat(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
