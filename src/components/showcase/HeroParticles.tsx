"use client";

import { useEffect, useMemo, useState } from "react";
import Particles, { ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import type { Engine, ISourceOptions } from "@tsparticles/engine";

async function initSlimEngine(engine: Engine): Promise<void> {
  await loadSlim(engine);
}

const PALETTE = {
  light: "#111110",
  dark: "#FFFFFF",
} as const;

function detectDarkTheme(): boolean {
  if (typeof window === "undefined") return false;

  const root = document.documentElement;
  if (root.classList.contains("dark") || root.dataset.theme === "dark") {
    return true;
  }

  if (!window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return false;
  }

  const bg = window.getComputedStyle(document.body).backgroundColor;
  const match = bg.match(
    /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/,
  );
  if (!match) return false;
  if (match[4] !== undefined && Number(match[4]) === 0) return false;

  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return luminance < 0.5;
}

/**
 * Subtle geometric constellation background scoped to the Hero section.
 */
export function HeroParticles() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => setIsDark(detectDarkTheme());
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", syncTheme);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", syncTheme);
    };
  }, []);

  const options = useMemo<ISourceOptions>(() => {
    const color = isDark ? PALETTE.dark : PALETTE.light;

    return {
      fullScreen: { enable: false },
      fpsLimit: 60,
      detectRetina: true,
      pauseOnBlur: true,
      pauseOnOutsideViewport: true,
      motion: {
        disable: false,
        reduce: {
          factor: 4,
          value: true,
        },
      },
      interactivity: {
        detectsOn: "window",
        events: {
          onHover: {
            enable: true,
            mode: ["bubble"],
          },
          onClick: {
            enable: true,
            mode: "repulse",
          },
        },
        modes: {
          grab: {
            distance: 150,
            links: {
              opacity: 0.35,
            },
          },
          bubble: {
            distance: 140,
            size: 3.5,
            opacity: 0.85,
            duration: 0.3,
          },
        },
      },
      particles: {
        number: {
          value: 125,
          density: {
            enable: true,
            width: 1440,
            height: 550,
          },
        },
        color: {
          value: color,
        },
        shape: {
          type: "circle",
        },
        size: {
          value: { min: 2, max: 4 },
        },
        opacity: {
          value: 0.2,
        },
        links: {
          enable: true,
          color,
          distance: 150,
          width: 0.75,
          opacity: 0.2,
        },
        move: {
          enable: true,
          speed: 0.3,
          direction: "none",
          outModes: {
            default: "out",
          },
        },
      },
      responsive: [
        {
          maxWidth: 767,
          options: {
            particles: {
              number: {
                value: 60,
              },
              links: {
                distance: 110,
              },
            },
            interactivity: {
              events: {
                onHover: {
                  enable: false,
                },
              },
            },
          },
        },
      ],
    };
  }, [isDark]);

  return (
    <ParticlesProvider init={initSlimEngine}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          maskImage:
            "linear-gradient(to bottom, black 60%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 60%, transparent 100%)",
        }}
      >
        <Particles
          id="hero-particles"
          className="h-full w-full select-none text-transparent"
          options={options}
        />
      </div>
    </ParticlesProvider>
  );
}
