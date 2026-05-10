import React from "react";

export function FormField({
  label,
  children,
  hint,
  htmlFor,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  htmlFor?: string;
}) {
  return (
    <label className="form-field" htmlFor={htmlFor}>
      <div className="form-label">{label}</div>
      {children}
      {hint ? <div className="form-hint">{hint}</div> : null}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`select ${props.className ?? ""}`} />;
}

export function Button({
  children,
  onClick,
  disabled,
  variant,
  type,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
  type?: "button" | "submit";
  className?: string;
}) {
  const variantClass =
    variant === "danger" ? "button-danger" : variant === "secondary" ? "button-secondary" : "button-primary";

  return (
    <button
      type={type ?? "button"}
      onClick={onClick}
      disabled={disabled}
      className={`button ${variantClass} ${className ?? ""}`}
    >
      {children}
    </button>
  );
}
