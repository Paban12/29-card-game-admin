import { useId } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowTrendUp, faArrowTrendDown, faChartColumn, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { Card, EmptyState, LoadingSkeleton } from './Primitives';
import CountUp from './CountUp';

export const COLORS = ['#635bff', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#7c3aed'];
export const RANGES = [7, 14, 30, 90];

/** Percent change between two real numbers, or null when they cannot be compared. */
export const trendPercent = (current, previous) => {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

/** Gradient stat card. `trend` is a percentage and is rendered only when it is a finite number. */
export function StatCard({ label, value, icon, tone = 'indigo', hint, trend, trendLabel = 'vs yesterday', loading }) {
  const hasTrend = typeof trend === 'number' && Number.isFinite(trend);
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-icon">{icon && <FontAwesomeIcon icon={icon} />}</div>
      <div>
        <div className="stat-label">{label}</div>
        {loading ? <span className="skeleton" style={{ width: 64, height: 28 }} /> : <div className="stat-value" data-testid={`stat-${label}`}>{typeof value === 'string' || typeof value === 'number' ? <CountUp value={value} /> : value}</div>}
        {hint && <div className="stat-hint">{hint}</div>}
        {hasTrend && !loading && (
          <div className="stat-trend" data-testid={`trend-${label}`}>
            <FontAwesomeIcon icon={trend >= 0 ? faArrowTrendUp : faArrowTrendDown} /> {trend > 0 ? '+' : ''}{trend}% <span className="sr-only">{trendLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}

const tipStyle = { borderRadius: 12, border: '1px solid #e6e9f2', boxShadow: '0 8px 24px rgba(23,32,51,.12)', fontSize: 12 };

/**
 * Chart card with optional day-range filter. Type: line | area | bar | stacked | pie.
 * Series are inferred from the data (first non-numeric key is the x axis) unless `series` is given.
 */
export default function ChartCard({
  title, data = [], type = 'line', loading, error, range, onRangeChange, ranges = RANGES, height = 260, series: seriesProp, emptyMessage = 'No data available for this chart yet.',
}) {
  const uid = useId().replace(/:/g, '');
  const list = Array.isArray(data) ? data : [];
  const sample = list[0] || {};
  const xKey = Object.keys(sample).find((k) => typeof sample[k] !== 'number') || Object.keys(sample)[0];
  const series = seriesProp || Object.keys(sample).filter((k) => k !== xKey && typeof sample[k] === 'number');
  const grad = (i) => `g-${uid}-${i}`;
  const defs = (
    <defs>
      {series.map((k, i) => (
        <linearGradient key={k} id={grad(i)} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.55} />
          <stop offset="100%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.04} />
        </linearGradient>
      ))}
    </defs>
  );
  const axes = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="#e6e9f2" vertical={false} />
      <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={16} />
      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={32} />
      <Tooltip contentStyle={tipStyle} cursor={{ fill: 'rgba(99,91,255,.06)' }} />
      <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
    </>
  );

  let chart = null;
  if (type === 'pie') {
    chart = (
      <PieChart>
        <Pie data={list} dataKey={series[0] || 'value'} nameKey={xKey} innerRadius={55} outerRadius={85} paddingAngle={3} label>
          {list.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={tipStyle} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    );
  } else if (type === 'bar' || type === 'stacked') {
    chart = (
      <BarChart data={list}>
        {defs}{axes}
        {series.map((k, i) => (
          <Bar key={k} dataKey={k} stackId={type === 'stacked' ? 'a' : undefined} fill={type === 'stacked' ? COLORS[i % COLORS.length] : `url(#${grad(i)})`}
            stroke={COLORS[i % COLORS.length]} radius={type === 'stacked' ? 0 : [6, 6, 0, 0]} />
        ))}
      </BarChart>
    );
  } else if (type === 'area') {
    chart = (
      <AreaChart data={list}>
        {defs}{axes}
        {series.map((k, i) => <Area key={k} type="monotone" dataKey={k} stroke={COLORS[i % COLORS.length]} strokeWidth={2} fill={`url(#${grad(i)})`} />)}
      </AreaChart>
    );
  } else {
    chart = (
      <LineChart data={list}>
        {axes}
        {series.map((k, i) => <Line key={k} type="monotone" dataKey={k} stroke={COLORS[i % COLORS.length]} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />)}
      </LineChart>
    );
  }

  const filter = onRangeChange && (
    <div className="range-switch" role="group" aria-label="Date range">
      {ranges.map((n) => (
        <button key={n} type="button" aria-pressed={range === n} aria-label={`Last ${n} days`} onClick={() => onRangeChange(n)}>{n}d</button>
      ))}
    </div>
  );

  let content;
  if (loading) content = <LoadingSkeleton height={height} />;
  else if (error) content = <EmptyState icon={faTriangleExclamation} title="Chart unavailable" message={error} />;
  else if (!list.length) content = <EmptyState icon={faChartColumn} title="No data" message={emptyMessage} />;
  else {
    content = (
      <div className="chart-box">
        <ResponsiveContainer width="100%" height={height}>{chart}</ResponsiveContainer>
      </div>
    );
  }
  return <Card title={title} actions={filter} className="chart-card">{content}</Card>;
}
export { ChartCard };
