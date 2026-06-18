import React from 'react';
import { motion } from 'framer-motion';

interface WeeklyBarChartProps {
  data: { label: string; value: number }[];
  color: string;
  height?: number;
  gridStep?: number;
}

function formatValue(val: number) {
  if (val >= 1000) return (val / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return val.toString();
}

export function WeeklyBarChart({ data, color, height = 150, gridStep }: WeeklyBarChartProps) {
  // Prevent division by zero and create sensible scale
  const maxDataVal = Math.max(...data.map((d) => d.value), 1);
  
  let maxVal = 0;
  let gridLines: number[] = [];

  if (gridStep) {
    maxVal = Math.max(Math.ceil(maxDataVal / gridStep) * gridStep, gridStep);
    for (let i = maxVal; i >= gridStep; i -= gridStep) {
      gridLines.push(i);
    }
  } else {
    maxVal = Math.ceil(maxDataVal * 1.1);
    gridLines = [maxVal, maxVal / 2];
  }

  return (
    <div className="flex flex-col w-full" style={{ height }}>
      {/* Chart Area (Bars + Grid) */}
      <div className="relative flex-1 w-full mt-4 mb-2">
        {/* Background Grid */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none z-0">
          {gridLines.map((val, idx) => (
            <div key={idx} className="w-full relative">
              <div className="text-[10px] font-bold text-muted-foreground absolute -top-4 left-0">
                {formatValue(val)}
              </div>
              <div className="w-full border-t border-dashed border-border/40"></div>
            </div>
          ))}

          {/* Bottom Line (0) */}
          <div className="w-full border-t border-border/30"></div>
        </div>

        {/* Bars */}
        <div className="absolute inset-0 flex items-end justify-between w-full gap-1 sm:gap-2 z-10 pl-8">
          {data.map((item, i) => {
            const hPercent = (item.value / maxVal) * 100;
            return (
              <div key={i} className="flex flex-col items-center justify-end w-full h-full group relative">
                {/* Tooltip */}
                <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-semibold bg-popover text-popover-foreground px-1.5 py-0.5 rounded border shadow-sm absolute bottom-full mb-1 pointer-events-none z-20 whitespace-nowrap">
                  {item.value.toLocaleString()}
                </div>
                
                {/* Bar */}
                <div className="w-full h-full relative flex items-end bg-muted/10 hover:bg-muted/20 transition-colors rounded-t-sm overflow-hidden">
                  <motion.div
                    className="w-full rounded-t-sm opacity-90 group-hover:opacity-100 transition-opacity"
                    style={{ backgroundColor: color }}
                    initial={{ height: 0 }}
                    animate={{ height: `${hPercent}%` }}
                    transition={{ duration: 0.8, delay: i * 0.05, ease: "easeOut" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* X-Axis Labels */}
      <div className="flex items-center justify-between w-full gap-1 sm:gap-2 pl-8">
        {data.map((item, i) => (
          <div key={i} className="w-full text-center">
            <span className="text-[10px] font-medium text-muted-foreground uppercase truncate block">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
