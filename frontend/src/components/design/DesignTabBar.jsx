/**
 * @param {{ tabs: Array<{ id: string, label: string }>, active: string, onChange: (id: string) => void }} props
 */
function DesignTabBar({ tabs, active, onChange }) {
  return (
    <div className="flex gap-1 border-b border-sand-deep/80 overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`shrink-0 px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors duration-200 ${
            active === t.id
              ? "border-accent text-heritage"
              : "border-transparent text-ink-muted hover:text-heritage"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export default DesignTabBar;
