import React, { useState } from 'react';
import { AlertCircle, PackageOpen, Star, X } from 'lucide-react';
import type { OrderStatus } from '../../types';
import { safeImageSrc } from '../../lib/format';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0';
  const variants = {
    primary: 'bg-[#111827] text-white hover:bg-[#1E3A5F]',
    secondary:
      'bg-white text-[#111827] border border-[#E4E7EC] hover:border-[#111827]',
    ghost: 'text-[#525B69] hover:text-[#111827] hover:bg-[#ECEFF3]',
    danger: 'bg-[#991B1B] text-white hover:bg-[#7F1D1D]',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[36px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
    lg: 'px-6 py-3 text-sm min-h-[46px]',
  };
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const InputField = React.forwardRef<HTMLInputElement, FieldProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const fieldId = id || props.name;
    return (
      <div className="space-y-1.5">
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-[#111827]"
        >
          {label}
        </label>
        <input
          ref={ref}
          id={fieldId}
          className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg text-[#111827] placeholder:text-[#8A94A6] transition-colors ${
            error
              ? 'border-[#991B1B] focus:border-[#991B1B]'
              : 'border-[#E4E7EC] focus:border-[#1E3A5F]'
          } ${className}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          {...props}
        />
        {error && (
          <p id={`${fieldId}-error`} className="text-xs text-[#991B1B]">
            {error}
          </p>
        )}
      </div>
    );
  }
);
InputField.displayName = 'InputField';

interface TextareaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export const TextareaField = React.forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const fieldId = id || props.name;
    return (
      <div className="space-y-1.5">
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#111827]">
          {label}
        </label>
        <textarea
          ref={ref}
          id={fieldId}
          className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg text-[#111827] placeholder:text-[#8A94A6] transition-colors ${
            error
              ? 'border-[#991B1B]'
              : 'border-[#E4E7EC] focus:border-[#1E3A5F]'
          } ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {error && <p className="text-xs text-[#991B1B]">{error}</p>}
      </div>
    );
  }
);
TextareaField.displayName = 'TextareaField';

interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  children: React.ReactNode;
}

export const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, error, id, className = '', children, ...props }, ref) => {
    const fieldId = id || props.name;
    return (
      <div className="space-y-1.5">
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#111827]">
          {label}
        </label>
        <select
          ref={ref}
          id={fieldId}
          className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg text-[#111827] transition-colors ${
            error ? 'border-[#991B1B]' : 'border-[#E4E7EC] focus:border-[#1E3A5F]'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-[#991B1B]">{error}</p>}
      </div>
    );
  }
);
SelectField.displayName = 'SelectField';

export function SafeImage({
  src,
  alt,
  className = '',
  width,
  height,
  loading = 'lazy',
}: {
  src?: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: 'lazy' | 'eager';
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ECEFF3] text-[#525B69] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <PackageOpen className="w-6 h-6 mb-1 opacity-60" strokeWidth={1.5} />
        <span className="text-xs leading-snug line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={safeImageSrc(src)}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-[#E9ECEF] rounded-md ${className}`}
      aria-hidden="true"
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 bg-white border border-[#E4E7EC] rounded-lg">
      <PackageOpen className="w-8 h-8 text-[#525B69] mb-4" strokeWidth={1.5} />
      <h3 className="text-lg font-semibold text-[#111827] mb-1.5">{title}</h3>
      <p className="text-sm text-[#525B69] max-w-md mb-6">{description}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white border border-[#E4E7EC] rounded-lg">
      <AlertCircle className="w-7 h-7 text-[#991B1B] mb-3" strokeWidth={1.5} />
      <h3 className="text-base font-semibold text-[#111827] mb-1">Unable to load data</h3>
      <p className="text-sm text-[#525B69] max-w-md mb-5">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function StarRating({
  rating,
  size = 'sm',
}: {
  rating: number;
  size?: 'sm' | 'md';
}) {
  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconCls} ${
            star <= Math.round(rating)
              ? 'fill-[#111827] text-[#111827]'
              : 'fill-transparent text-[#CBD2D9]'
          }`}
          strokeWidth={1.5}
        />
      ))}
    </div>
  );
}

/**
 * Clean unboxed typographic order status label (Zero-Pill discipline).
 */
export function StatusText({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    pending: 'text-[#9A5B13]',
    paid: 'text-[#1E3A5F]',
    shipped: 'text-[#1D4E89]',
    delivered: 'text-[#166534]',
    cancelled: 'text-[#991B1B]',
  };
  const labels: Record<OrderStatus, string> = {
    pending: 'Pending payment',
    paid: 'Paid',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  return (
    <span className={`text-xs font-semibold tabular-nums whitespace-nowrap ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white border border-[#E4E7EC] rounded-lg shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-lg font-semibold text-[#111827] font-sans">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-md text-[#525B69] hover:text-[#111827] hover:bg-[#ECEFF3] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
