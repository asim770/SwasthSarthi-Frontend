import React from "react";
import { FolderOpen } from "lucide-react";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = "",
}) => {
  return (
    <div className={`flex flex-col items-center justify-center p-10 sm:p-12 text-center bg-white rounded-[2px] border border-[#D0E5E1] ${className}`}>
      <div className="w-11 h-11 rounded-[2px] bg-[#F0F7F6] flex items-center justify-center text-[#0F766E] mb-3 border border-[#D0E5E1]">
        {icon || <FolderOpen className="w-5 h-5 text-[#0F766E]" />}
      </div>
      <h4 className="text-sm font-semibold text-[#0F172A] mb-1">{title}</h4>
      <p className="text-xs text-[#64748B] max-w-md mb-4 leading-relaxed">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
};
