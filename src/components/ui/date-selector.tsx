'use client';

import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DateSelectorProps {
  /** The date value in YYYY-MM-DD format, or empty string */
  value: string;
  /** Callback fired when the date changes. Passes the new YYYY-MM-DD string. */
  onChange: (dateString: string) => void;
  /** Number of years to show in the past (default: 120) */
  yearsPast?: number;
  /** Number of years to show in the future (default: 0) */
  yearsFuture?: number;
}

export function DateSelector({ value, onChange, yearsPast = 120, yearsFuture = 10 }: DateSelectorProps) {
  // Parse existing value
  const parts = value ? value.split('-') : ['', '', ''];
  const currentYearVal = parts[0] || '';
  const currentMonthVal = parts[1] || '';
  const currentDayVal = parts[2] || '';

  // Generate ranges
  const currentYear = new Date().getFullYear();
  const totalYears = yearsPast + yearsFuture + 1;
  const startYear = currentYear + yearsFuture;
  
  const years = Array.from({ length: totalYears }, (_, i) => (startYear - i).toString());
  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  
  // Calculate max days for the currently selected month and year
  const getDaysInMonth = (yearStr: string, monthStr: string) => {
    const y = parseInt(yearStr, 10);
    const m = parseInt(monthStr, 10);
    if (!y || !m) return 31; // Default if incomplete
    return new Date(y, m, 0).getDate();
  };

  const daysInCurrentMonth = getDaysInMonth(currentYearVal || currentYear.toString(), currentMonthVal || '01');
  const days = Array.from({ length: daysInCurrentMonth }, (_, i) => (i + 1).toString().padStart(2, '0'));

  const handleChange = (type: 'year' | 'month' | 'day', newValue: string) => {
    let y = type === 'year' ? newValue : currentYearVal || currentYear.toString();
    let m = type === 'month' ? newValue : currentMonthVal || '01';
    let d = type === 'day' ? newValue : currentDayVal || '01';

    // If month/year changes, make sure the day is still valid (e.g., Feb 31 -> Feb 28)
    if (type === 'year' || type === 'month') {
      const maxDays = getDaysInMonth(y, m);
      if (parseInt(d, 10) > maxDays) {
        d = maxDays.toString().padStart(2, '0');
      }
    }

    onChange(`${y}-${m}-${d}`);
  };

  return (
    <div className="flex gap-1.5 w-full">
      <Select value={currentMonthVal} onValueChange={(v) => handleChange('month', v || '')}>
        <SelectTrigger className="h-9 flex-1 px-2 text-sm">
          <SelectValue placeholder="MM" />
        </SelectTrigger>
        <SelectContent>
          {months.map((m) => (
            <SelectItem key={m} value={m}>{m}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={currentDayVal} onValueChange={(v) => handleChange('day', v || '')}>
        <SelectTrigger className="h-9 flex-1 px-2 text-sm">
          <SelectValue placeholder="DD" />
        </SelectTrigger>
        <SelectContent>
          {days.map((d) => (
            <SelectItem key={d} value={d}>{d}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={currentYearVal} onValueChange={(v) => handleChange('year', v || '')}>
        <SelectTrigger className="h-9 flex-1 px-2 text-sm">
          <SelectValue placeholder="YYYY" />
        </SelectTrigger>
        <SelectContent>
          {years.map((y) => (
            <SelectItem key={y} value={y}>{y}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
