import type React from "react";
import { inputClass } from "../payrollUtils";

export const Field: React.FC<{
  label: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}> = ({ label, hint, error, children }) => (
  <label className="flex flex-col gap-1.5 min-w-0">
    <span className="text-sm font-medium text-black-80">{label}</span>
    {children}
    {error ? (
      <span className="text-xs text-red-600">{error}</span>
    ) : (
      hint && <span className="text-xs text-black-50">{hint}</span>
    )}
  </label>
);

/** Rupee box. Keeps the text as typed; read it with toAmount(). */
export const MoneyInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
  error?: boolean;
  disabled?: boolean;
}> = ({ value, onChange, error, disabled }) => (
  <span className="relative block">
    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-black-50">₹</span>
    <input
      inputMode="decimal"
      value={value}
      disabled={disabled}
      placeholder="0"
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass(error)} pl-8!`}
    />
  </span>
);

export const LoadError: React.FC<{ text: string; onRetry: () => void }> = ({ text, onRetry }) => (
  <div className="py-20 text-center">
    <p className="text-sm font-semibold text-black-80">{text}</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-2 text-sm font-medium text-primary hover:underline cursor-pointer"
    >
      Try again
    </button>
  </div>
);
