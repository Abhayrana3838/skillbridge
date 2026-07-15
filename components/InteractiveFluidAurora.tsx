"use client";
import { useEffect, useRef } from "react";

interface Wave {
  y: number;
  length: number;
  amplitude: number;
  speed: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

export default function InteractiveFluidAurora() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener("resize", resize);

    // Mouse interactive coordinates
    const mouse = { x: -1000, y: -1000, tx: -1000, ty: -1000, radius: 250 };
    const onMouseMove = (e: MouseEvent) => {
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
    };
    window.addEventListener("mousemove", onMouseMove);

    // Dynamic wave definitions for fluid motion
    const waves: Wave[] = [
      {
        y: height * 0.4,
        length: 0.002,
        amplitude: 80,
        speed: 0.008,
        color: "rgba(99, 102, 241, 0.25)", // Indigo
      },
      {
        y: height * 0.5,
        length: 0.0015,
        amplitude: 110,
        speed: -0.006,
        color: "rgba(6, 182, 212, 0.22)", // Teal/Cyan
      },
      {
        y: height * 0.6,
        length: 0.003,
        amplitude: 70,
        speed: 0.01,
        color: "rgba(217, 70, 239, 0.18)", // Fuchsia/Rose
      },
      {
        y: height * 0.45,
        length: 0.001,
        amplitude: 95,
        speed: -0.004,
        color: "rgba(234, 179, 8, 0.15)", // Cosmic Gold
      },
    ];

    // Ambient floating particles
    const particles: Particle[] = [];
    const particleCount = 60;
    const colors = [
      "rgba(129, 140, 248, 0.6)", // light indigo
      "rgba(103, 232, 249, 0.6)", // light cyan
      "rgba(244, 114, 182, 0.5)", // light pink
      "rgba(253, 224, 71, 0.5)",  // light gold
    ];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.5 + 0.3,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    let time = 0;

    const render = () => {
      time += 0.5;

      // Mouse smooth interpolation
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;

      // Draw background cosmic sky (Deep midnight violet/teal gradient)
      const skyGradient = ctx.createRadialGradient(
        width / 2,
        0,
        100,
        width / 2,
        height,
        width
      );
      skyGradient.addColorStop(0, "#080616"); // Deepest violet
      skyGradient.addColorStop(0.4, "#050e1b"); // Deepest midnight blue
      skyGradient.addColorStop(0.8, "#041416"); // Deep obsidian teal
      skyGradient.addColorStop(1, "#03040c"); // Black space
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, width, height);

      // Draw interactive mouse glow
      if (mouse.x > -1000) {
        const mouseGlow = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          mouse.radius
        );
        mouseGlow.addColorStop(0, "rgba(99, 102, 241, 0.15)"); // Indigo core
        mouseGlow.addColorStop(0.5, "rgba(6, 182, 212, 0.07)"); // Teal outer
        mouseGlow.addColorStop(1, "transparent");
        ctx.fillStyle = mouseGlow;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, mouse.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw fluid morphing waves
      waves.forEach((wave, idx) => {
        ctx.beginPath();
        ctx.moveTo(0, height);

        // Render wave using trig wave superposition
        for (let x = 0; x <= width; x += 10) {
          // Dynamic wave shape calculation
          let y =
            wave.y +
            Math.sin(x * wave.length + time * wave.speed) * wave.amplitude +
            Math.cos(x * 0.0005 + time * 0.002) * 30;

          // Mouse proximity displacement
          const dx = x - mouse.x;
          if (mouse.x > -1000 && Math.abs(dx) < mouse.radius) {
            const dy = y - mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < mouse.radius) {
              const factor = (mouse.radius - dist) / mouse.radius;
              y += Math.sin(time * 0.05 + idx) * 45 * factor;
            }
          }

          ctx.lineTo(x, y);
        }

        ctx.lineTo(width, height);
        ctx.closePath();

        // Wave fill with organic gradient
        const waveGrad = ctx.createLinearGradient(0, 0, 0, height);
        waveGrad.addColorStop(0, wave.color);
        waveGrad.addColorStop(0.5, "rgba(3, 4, 12, 0.1)");
        waveGrad.addColorStop(1, "transparent");

        ctx.fillStyle = waveGrad;
        ctx.fill();
      });

      // Render floating stars/particles drifting through fluid space
      particles.forEach((p) => {
        // Move particle
        p.x += p.vx;
        p.y += p.vy;

        // Interactive mouse repulsion
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          const force = (150 - dist) / 150;
          p.x += (dx / dist) * force * 2;
          p.y += (dy / dist) * force * 2;
        }

        // Loop boundaries
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Sparkle alpha oscillation
        const sparkle = Math.sin(time * 0.02 + p.x) * 0.15;
        const currentAlpha = Math.max(0.1, Math.min(1, p.alpha + sparkle));

        ctx.fillStyle = p.color.replace("0.5", `${currentAlpha}`).replace("0.6", `${currentAlpha}`);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none -z-50"
      style={{ mixBlendMode: "screen" }}
    />
  );
}
