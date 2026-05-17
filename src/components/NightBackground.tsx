"use client";

import { useEffect, useRef } from "react";

export default function NightBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let stars: Array<{
      x: number;
      y: number;
      size: number;
      opacity: number;
      twinkleSpeed: number;
      twinkleOffset: number;
    }> = [];
    let cityLights: Array<{
      x: number;
      y: number;
      w: number;
      h: number;
      color: string;
      flicker: number;
      flickerSpeed: number;
    }> = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initScene();
    };

    const initScene = () => {
      const w = canvas.width;
      const h = canvas.height;

      // Stars
      stars = Array.from({ length: 180 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.65,
        size: Math.random() * 1.8 + 0.3,
        opacity: Math.random() * 0.6 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinkleOffset: Math.random() * Math.PI * 2,
      }));

      // City lights (windows in buildings)
      cityLights = [];
      const buildingCount = Math.floor(w / 60) + 5;
      for (let b = 0; b < buildingCount; b++) {
        const buildingX = (b / buildingCount) * w + Math.random() * 40 - 20;
        const buildingH = Math.random() * h * 0.35 + h * 0.15;
        const buildingW = Math.random() * 60 + 30;
        const floors = Math.floor(buildingH / 16);
        const cols = Math.floor(buildingW / 12);

        for (let f = 0; f < floors; f++) {
          for (let c = 0; c < cols; c++) {
            if (Math.random() > 0.45) {
              const hue = Math.random() > 0.7 ? 45 : Math.random() > 0.5 ? 200 : 30;
              const sat = Math.random() > 0.6 ? "60%" : "30%";
              cityLights.push({
                x: buildingX + c * 12 + Math.random() * 4,
                y: h - buildingH + f * 16 + Math.random() * 4,
                w: Math.random() * 5 + 3,
                h: Math.random() * 6 + 4,
                color: `hsl(${hue}, ${sat}, ${50 + Math.random() * 20}%)`,
                flicker: Math.random(),
                flickerSpeed: Math.random() * 0.005,
              });
            }
          }
        }
      }
    };

    let frame = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      frame++;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.75);
      skyGrad.addColorStop(0, "#050510");
      skyGrad.addColorStop(0.5, "#080820");
      skyGrad.addColorStop(1, "#0d1030");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Moon glow
      const moonX = w * 0.78;
      const moonY = h * 0.12;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 120);
      moonGlow.addColorStop(0, "rgba(200, 210, 255, 0.12)");
      moonGlow.addColorStop(0.4, "rgba(150, 170, 255, 0.06)");
      moonGlow.addColorStop(1, "transparent");
      ctx.fillStyle = moonGlow;
      ctx.fillRect(0, 0, w, h);

      // Moon
      ctx.beginPath();
      ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(220, 225, 255, 0.85)";
      ctx.fill();

      // Stars
      stars.forEach((star) => {
        const twinkle = Math.sin(frame * star.twinkleSpeed + star.twinkleOffset);
        const opacity = star.opacity + twinkle * 0.3;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200, 210, 255, ${Math.max(0, Math.min(1, opacity))})`;
        ctx.fill();
      });

      // Horizon haze
      const hazeGrad = ctx.createLinearGradient(0, h * 0.55, 0, h * 0.72);
      hazeGrad.addColorStop(0, "transparent");
      hazeGrad.addColorStop(1, "rgba(20, 25, 60, 0.9)");
      ctx.fillStyle = hazeGrad;
      ctx.fillRect(0, h * 0.55, w, h * 0.17);

      // Buildings silhouette
      const buildingsGrad = ctx.createLinearGradient(0, h * 0.55, 0, h);
      buildingsGrad.addColorStop(0, "#0a0c1a");
      buildingsGrad.addColorStop(1, "#060810");
      ctx.fillStyle = buildingsGrad;
      ctx.fillRect(0, h * 0.6, w, h * 0.4);

      // City light glows (reflections)
      cityLights.forEach((light) => {
        if (light.y > h * 0.6) {
          const glow = ctx.createRadialGradient(
            light.x,
            light.y,
            0,
            light.x,
            light.y,
            25
          );
          const flicker = Math.sin(frame * light.flickerSpeed + light.flicker) * 0.15 + 0.85;
          glow.addColorStop(0, `${light.color}`.replace(")", `, ${0.35 * flicker})`).replace("hsl(", "hsla("));
          glow.addColorStop(1, "transparent");
          ctx.fillStyle = glow;
          ctx.fillRect(light.x - 25, light.y - 25, 50, 50);

          // Window rect
          ctx.fillStyle = light.color
            .replace(")", `, ${0.75 * flicker})`)
            .replace("hsl(", "hsla(");
          ctx.fillRect(light.x, light.y, light.w, light.h);
        }
      });

      // Street light reflections on ground
      const reflGrad = ctx.createLinearGradient(0, h * 0.9, 0, h);
      reflGrad.addColorStop(0, "rgba(30, 40, 100, 0.4)");
      reflGrad.addColorStop(1, "rgba(10, 15, 40, 0.8)");
      ctx.fillStyle = reflGrad;
      ctx.fillRect(0, h * 0.9, w, h * 0.1);

      // Fog / atmosphere
      const fogGrad = ctx.createLinearGradient(0, h * 0.65, 0, h * 0.85);
      fogGrad.addColorStop(0, "transparent");
      fogGrad.addColorStop(0.5, "rgba(15, 20, 50, 0.3)");
      fogGrad.addColorStop(1, "transparent");
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, h * 0.65, w, h * 0.2);

      animationId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
