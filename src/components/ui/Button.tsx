import React from "react";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  className = "",
  disabled,
  ...props
}) => {
  const baseStyles =
    "inline-flex items-center justify-center font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none rounded-[2px] cursor-pointer";

  const sizeStyles = {
    sm: "h-8 text-xs px-3 gap-1.5",
    md: "h-9 text-sm px-4 gap-2",
    lg: "h-10 text-sm px-5 gap-2",
  };

  const variantStyles = {
    primary: "bg-[#0F766E] text-white hover:bg-[#0D655E] active:bg-[#115E59] border border-[#0F766E]",
    secondary: "bg-white text-[#0F172A] border border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8]",
    outline: "bg-transparent text-[#0F766E] border border-[#B6D6D0] hover:bg-[#F0F7F6] hover:border-[#0F766E]",
    ghost: "bg-transparent text-[#475569] hover:bg-[#F0F7F6] hover:text-[#0F172A]",
    danger: "bg-[#DC2626] text-white hover:bg-[#B91C1C] active:bg-[#991B1B] border border-[#DC2626]",
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  );
};
