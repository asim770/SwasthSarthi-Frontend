import React from "react";

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  badge,
  trend,
}) => {
  return (
    <div className="bg-white border border-[#D0E5E1] rounded-[2px] p-5 hover:border-[#99CBC2] transition-colors">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-[#64748B]">
          {title}
        </span>
        <div className="w-8 h-8 rounded-[2px] bg-[#F0F7F6] border border-[#D0E5E1] flex items-center justify-center text-[#0F766E]">
          {icon}
        </div>
      </div>
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-2xl font-semibold text-[#0F172A] tracking-tight">{value}</span>
        {badge}
      </div>
      <div className="flex items-center justify-between text-xs text-[#64748B]">
        {subtitle && <span>{subtitle}</span>}
        {trend && (
          <span
            className={`font-medium ${
              trend.isPositive ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {trend.value}
          </span>
        )}
      </div>
    </div>
  );
};
