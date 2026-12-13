import { useEffect, useRef, useState } from 'react';

export function SignalCursor() {
  const [point, setPoint] = useState({ x: -100, y: -100, visible: false, interactive: false });
  const frame = useRef<number | null>(null);
  const nextPoint = useRef(point);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return undefined;

    document.documentElement.classList.add('qa-custom-cursor-active');

    const commit = () => {
      frame.current = null;
      setPoint(nextPoint.current);
    };
    const onMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest('a, button, [role="button"], canvas, [data-cursor="interactive"]') : null;
      nextPoint.current = { x: event.clientX, y: event.clientY, visible: true, interactive: Boolean(target) };
      if (frame.current === null) frame.current = window.requestAnimationFrame(commit);
    };
    const onLeave = () => {
      nextPoint.current = { ...nextPoint.current, visible: false };
      if (frame.current === null) frame.current = window.requestAnimationFrame(commit);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.documentElement.classList.remove('qa-custom-cursor-active');
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    };
  }, []);

  return <div className={`qa-signal-cursor${point.visible ? ' is-visible' : ''}${point.interactive ? ' is-interactive' : ''}`} aria-hidden="true" style={{ transform: `translate3d(${point.x - 11}px, ${point.y - 11}px, 0)` }}><span className="qa-signal-cursor-ring" /><span className="qa-signal-cursor-dot" /></div>;
}
