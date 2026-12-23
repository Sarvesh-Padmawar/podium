export default function Card({ children, className = '', as: Element = 'section' }) {
  return (
    <Element className={`rounded-xl border border-border bg-surface ${className}`}>
      {children}
    </Element>
  );
}
