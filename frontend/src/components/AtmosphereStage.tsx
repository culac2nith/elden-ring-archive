import { siteAsset } from '../runtime';
import { useEffect, useRef } from 'react';
import type { ThemeAtmosphere } from '@shared/contract';

interface AtmosphereStageProps {
  theme: ThemeAtmosphere;
  activeView: 'overview' | 'achievements' | 'atlas' | 'collection';
  veilActive: boolean;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  depth: number;
  warm: boolean;
}

export function AtmosphereStage({ theme, activeView, veilActive }: AtmosphereStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  const viewRef = useRef(activeView);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    viewRef.current = activeView;
  }, [activeView]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointerX = width * 0.5;
    let pointerY = height * 0.4;

    const particles: Particle[] = [];
    const COUNT = 64;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      particles.length = 0;
      for (let i = 0; i < COUNT; i++) {
        const depth = 0.35 + Math.random() * 0.95;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: (0.7 + Math.random() * 1.45) * depth,
          vx: (0.14 + Math.random() * 0.35) * depth,
          vy: (0.18 + Math.random() * 0.48) * depth,
          alpha: 0.16 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          depth,
          warm: Math.random() < 0.24,
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    resize();
    seed();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let t = 0;
    const render = () => {
      t += 0.012;
      ctx.clearRect(0, 0, width, height);

      const currentTheme = themeRef.current;
      const viewOpacity = viewRef.current === 'atlas' ? 0.35 : 0.82;
      const parallaxX = ((pointerX / Math.max(width, 1)) - 0.5) * 14;
      const parallaxY = ((pointerY / Math.max(height, 1)) - 0.5) * 8;

      for (const p of particles) {
        if (currentTheme === 'snowfield') {
          p.x += p.vx + Math.sin(t + p.phase) * 0.22;
          p.y += p.vy;
        } else {
          p.x += Math.cos(t * 0.45 + p.phase) * 0.12 * p.depth;
          p.y -= p.vy * 0.28;
        }

        if (p.x > width + 16) p.x = -16;
        if (p.x < -16) p.x = width + 16;
        if (p.y > height + 16) p.y = -16;
        if (p.y < -16) p.y = height + 16;

        const twinkle = 0.65 + 0.35 * Math.sin(t * 1.8 + p.phase);
        const alpha = p.alpha * twinkle * viewOpacity;
        const dx = p.x - parallaxX * p.depth;
        const dy = p.y - parallaxY * p.depth;

        ctx.beginPath();
        ctx.arc(dx, dy, p.r, 0, Math.PI * 2);
        if (currentTheme === 'snowfield') {
          ctx.fillStyle = p.warm
            ? `rgba(242, 212, 148, ${alpha * 0.92})`
            : `rgba(226, 232, 240, ${alpha * 0.72})`;
        } else {
          ctx.fillStyle = p.warm
            ? `rgba(228, 200, 142, ${alpha * 0.85})`
            : `rgba(222, 226, 246, ${alpha * 0.82})`;
        }
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <>
      <div className="stage-bg-layer" aria-hidden="true">
        <img
          src={siteAsset('assets/backgrounds/bg-snow-bridge.jpg')}
          alt=""
          className="bg-photo snowfield"
        />
        <img
          src={siteAsset('assets/backgrounds/bg-eternal-city.jpg')}
          alt=""
          className="bg-photo eternal"
        />
      </div>
      <div className="stage-scrim" aria-hidden="true" />
      <canvas id="atmosphere-canvas" ref={canvasRef} aria-hidden="true" />
      <div className={`theme-veil${veilActive ? ' active' : ''}`} aria-hidden="true" />
    </>
  );
}
