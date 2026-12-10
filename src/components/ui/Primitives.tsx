"use client";

import React from "react";
import type { SkillLevel } from "@/types/pickleball";
import { X, CheckCircle2, AlertCircle } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "success" | "danger" | "ghost" | "dark";
  size?: "xs" | "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-sky-600 text-white hover:bg-sky-700 active:bg-sky-800 shadow-xs border border-sky-600",
    dark: "bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-950 shadow-xs border border-slate-900",
    secondary:
      "bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 border border-slate-200 shadow-2xs",
    success:
      "bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 shadow-xs border border-emerald-600",
    danger:
      "bg-rose-50 text-rose-700 hover:bg-rose-100 active:bg-rose-200 border border-rose-200",
    ghost:
      "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent",
  };

  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    xs: "px-2.5 py-1 text-xs rounded-lg gap-1",
    sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
    md: "px-4 py-2 text-sm rounded-xl gap-2",
    lg: "px-5 py-2.5 text-sm rounded-xl gap-2",
  };

  return (
    <button
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function SkillBadge({ skill }: { skill: SkillLevel | null }) {
  const styles: Record<SkillLevel, string> = {
    pro: "bg-violet-50 text-violet-700 ring-violet-200",
    advanced: "bg-sky-50 text-sky-700 ring-sky-200",
    intermediate: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    beginner: "bg-amber-50 text-amber-700 ring-amber-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${
        skill ? styles[skill] : "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      {skill ?? "Unrated"}
    </span>
  );
}

export function AlertBanner({
  type,
  children,
  onDismiss,
}: {
  type: "success" | "error";
  children: React.ReactNode;
  onDismiss?: () => void;
}) {
  const isSuccess = type === "success";
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
        isSuccess
          ? "border-emerald-200 bg-emerald-50/90 text-emerald-900"
          : "border-rose-200 bg-rose-50/90 text-rose-900"
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
        )}
        <span>{children}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-slate-400 hover:bg-black/5 hover:text-slate-700 cursor-pointer"
          aria-label="Dismiss alert"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  danger,
  busy,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  danger?: boolean;
  busy?: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={busy}>
            Go back
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            size="sm"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Working..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

