function Button({
  children,
  type = "button",
  variant = "primary",
  disabled = false,
  onClick,
}) {
  const base =
    "inline-flex items-center justify-center rounded-sm text-sm font-semibold tracking-wide transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:ring-offset-2 focus:ring-offset-parchment disabled:opacity-50 disabled:pointer-events-none";

  const variants = {
    primary:
      "bg-accent text-heritage hover:bg-accent-hover px-4 py-2",
    secondary:
      "bg-transparent border border-ink/15 text-ink hover:bg-sand-deep/80 px-4 py-2",
    danger:
      "bg-red-700 text-white hover:bg-red-800 px-4 py-2",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]}`}
    >
      {children}
    </button>
  );
}

export default Button;
