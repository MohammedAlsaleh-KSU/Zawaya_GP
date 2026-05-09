function Input({ label, type = "text", value, onChange, placeholder }) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-ink-muted">
          {label}
        </label>
      )}

      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-sm border border-sand-deep bg-parchment px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent-dim"
      />
    </div>
  );
}

export default Input;
