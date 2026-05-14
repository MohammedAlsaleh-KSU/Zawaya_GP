function Card({ children, className = "" }) {
  return (
    <div
      className={`bg-parchment border border-sand-deep/80 rounded-sm p-6 shadow-[0_1px_0_rgba(20,18,16,0.06)] ${className}`}
    >
      {children}
    </div>
  );
}

export default Card;
