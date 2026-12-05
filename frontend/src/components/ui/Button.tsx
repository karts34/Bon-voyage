"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "cyan";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-aurora-primary text-aurora-text-primary shadow-aurora-glow hover:brightness-110 active:scale-[0.99] border border-aurora-border-active/40",
  secondary:
    "bg-aurora-bg-elevated text-aurora-text-primary border border-aurora-border-default hover:border-aurora-border-hover hover:bg-aurora-bg-card",
  ghost:
    "bg-transparent text-aurora-text-secondary hover:text-aurora-text-primary hover:bg-aurora-bg-card/60 border border-transparent",
  danger:
    "bg-aurora-status-error/15 text-aurora-status-error border border-aurora-status-error/40 hover:bg-aurora-status-error/25",
  cyan:
    "bg-aurora-cyan text-aurora-bg-main font-semibold hover:brightness-110 border border-aurora-accent-neonCyan/40",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-3.5 text-sm rounded-md",
  md: "min-h-[44px] px-5 text-sm rounded-md",
  lg: "min-h-[48px] px-6 text-base rounded-md",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  leftIcon,
  rightIcon,
  children,
  className = "",
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading ? (
        <span
          className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          aria-hidden="true"
        />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: ButtonVariant;
}

export function IconButton({
  label,
  variant = "secondary",
  children,
  className = "",
  ...rest
}: IconButtonProps) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-md transition-all ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
