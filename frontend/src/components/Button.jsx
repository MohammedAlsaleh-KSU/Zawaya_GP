function Button({
  children,
  type = "button",
  variant = "primary",
  disabled = false,
  onClick,
}) {
  const base =
    "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-black/20 disabled:opacity-50 disabled:pointer-events-none";

  const variants = {
    primary: "bg-black text-white hover:bg-gray-900 px-4 py-2",
    secondary:
      "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 px-4 py-2",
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
