import React from 'react';

interface TrendSparklineProps {
  data: number[];
  color: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
}

export function TrendSparkline({ data, color, width = 100, height = 30, strokeWidth = 2 }: TrendSparklineProps) {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1; // Prevent division by zero

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    // Invert y because SVG 0,0 is top-left
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  });

  const pathD = `M ${points.join(' L ')}`;

  // Create a gradient fill path
  const fillPoints = [...points, `${width},${height}`, `0,${height}`];
  const fillPathD = `M ${fillPoints.join(' L ')} Z`;

  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={`sparkline-gradient-${color}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      
      {/* Fill area */}
      <path
        d={fillPathD}
        fill={`url(#sparkline-gradient-${color})`}
        stroke="none"
      />
      
      {/* Line */}
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      {/* Last point dot */}
      {data.length > 0 && (
        <circle
          cx={width}
          cy={height - ((data[data.length - 1] - min) / range) * height}
          r={strokeWidth * 1.5}
          fill={color}
          stroke="white"
          strokeWidth={1}
        />
      )}
    </svg>
  );
}
