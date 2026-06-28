import React from 'react';
import { checkPasswordStrength } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Check, X } from 'lucide-react';

export function PasswordStrengthIndicator({ password }: { password: string }) {
  const { score, strengthLabel, criteria } = checkPasswordStrength(password);

  if (!password) return null;

  return (
    <div className="space-y-2 mt-2 bg-muted/30 p-3 rounded-md border border-border/50">
      {/* Strength Bar */}
      <div className="flex gap-1 h-1.5 w-full">
        {[1, 2, 3, 4, 5].map((index) => (
          <div
            key={index}
            className={cn(
              "h-full flex-1 rounded-full transition-colors",
              score >= index 
                ? score <= 2 
                  ? "bg-red-500" 
                  : score < 5 
                    ? "bg-amber-500" 
                    : "bg-emerald-500"
                : "bg-muted-foreground/20"
            )}
          />
        ))}
      </div>
      
      <div className="flex justify-between items-center pt-1">
        <span className="text-xs text-muted-foreground font-medium">Password Strength</span>
        <span className={cn(
          "text-xs font-bold",
          score <= 2 ? "text-red-500" : score < 5 ? "text-amber-500" : "text-emerald-500"
        )}>
          {strengthLabel}
        </span>
      </div>

      {/* Criteria Checklist */}
      <ul className="space-y-1.5 text-xs pt-1">
        {criteria.map((item, i) => (
          <li key={i} className="flex items-center gap-2">
            {item.met ? (
              <Check className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
            ) : (
              <X className="w-3.5 h-3.5 text-muted-foreground/60 flex-shrink-0" />
            )}
            <span className={item.met ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
