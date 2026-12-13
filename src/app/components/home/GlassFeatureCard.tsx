import type { CSSProperties, PointerEvent } from 'react';
import type { LucideIcon } from 'lucide-react';

type GlassFeatureCardProps = {
  index: number;
  icon: LucideIcon;
  title: string;
  description: string;
};

type GlassCardStyle = CSSProperties & {
  '--glass-x'?: string;
  '--glass-y'?: string;
};

/** Proximity Glass Grid and Anti-Gravity Bento-inspired card with pointer-following depth light. */
export function GlassFeatureCard({ index, icon: Icon, title, description }: GlassFeatureCardProps) {
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--glass-x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--glass-y', `${event.clientY - rect.top}px`);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--glass-x', '50%');
    event.currentTarget.style.setProperty('--glass-y', '20%');
  };

  return (
    <article
      className={`feature-card feature-card-${index}`}
      style={{ '--glass-x': '50%', '--glass-y': '20%' } as GlassCardStyle}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="feature-card-icon" aria-hidden="true">
        <Icon size={22} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      <span className="feature-card-index" aria-hidden="true">0{index}</span>
    </article>
  );
}
