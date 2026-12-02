import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, helperText, error, leftIcon, className = "", id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-[#1E293B] mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B]">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full h-9 rounded-[2px] border text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15 focus:border-[#0F766E] disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed ${leftIcon ? "pl-9 pr-3" : "px-3"
              } ${error
                ? "border-red-400 focus:ring-red-600/15 focus:border-red-600"
                : "border-[#CBD5E1]"
              } ${className}`}
            {...props}
          />
        </div>
        {error ? (
          <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>
        ) : helperText ? (
          <p className="mt-1 text-xs text-[#64748B]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
