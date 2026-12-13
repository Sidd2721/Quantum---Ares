import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';

type SurfaceProps<T extends ElementType = 'section'> = {
  as?: T;
  variant?: 'glass' | 'solid' | 'raised';
  children: ReactNode;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children' | 'className'>;

export function Surface<T extends ElementType = 'section'>({ as, variant = 'glass', children, className = '', ...props }: SurfaceProps<T>) {
  const Component = (as ?? 'section') as ElementType;
  return <Component className={`qa-surface qa-surface-${variant} ${className}`.trim()} {...props}>{children}</Component>;
}

export function Panel({ title, eyebrow, description, actions, children, className = '', ...props }: ComponentPropsWithoutRef<'section'> & {
  title?: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <Surface className={`qa-design-panel ${className}`.trim()} {...props}>
      {(title || eyebrow || description || actions) && (
        <header className="qa-design-panel-header">
          <div>
            {eyebrow && <MonoLabel>{eyebrow}</MonoLabel>}
            {title && <h2 className="qa-design-panel-title">{title}</h2>}
            {description && <p className="qa-design-panel-copy">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className="qa-design-panel-body">{children}</div>
    </Surface>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: string; actions?: ReactNode }) {
  return (
    <header className="qa-design-page-header">
      <div>
        {eyebrow && <MonoLabel>{eyebrow}</MonoLabel>}
        <h1 className="qa-design-page-title">{title}</h1>
        {description && <p className="qa-design-page-copy">{description}</p>}
      </div>
      {actions && <div className="qa-design-page-actions">{actions}</div>}
    </header>
  );
}

export function Section({ title, description, children, className = '' }: { title?: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`qa-design-section ${className}`.trim()}>
      {(title || description) && <div className="qa-design-section-heading">{title && <h2>{title}</h2>}{description && <p>{description}</p>}</div>}
      {children}
    </section>
  );
}

export function MonoLabel({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'primary' | 'copper' | 'ion' }) {
  return <span className={`qa-mono-label qa-mono-label-${tone}`}>{children}</span>;
}

export function Stat({ label, value, detail, tone = 'primary' }: { label: string; value: ReactNode; detail?: string; tone?: 'primary' | 'copper' | 'ion' | 'danger' }) {
  return <div className={`qa-design-stat qa-design-stat-${tone}`}><MonoLabel>{label}</MonoLabel><strong>{value}</strong>{detail && <span>{detail}</span>}</div>;
}
