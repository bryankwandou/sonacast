---
colors:
  canvas-dark: "#08090D"
  canvas-light: "#F7F7F3"
  surface-1-dark: "#11131A"
  surface-1-light: "#FFFFFF"
  surface-2-dark: "#171A23"
  surface-2-light: "#EFEFE9"
  ink-dark: "#F5F5F0"
  ink-light: "#0F172A"
  ink-muted-dark: "#A1A6B3"
  ink-muted-light: "#475569"
  primary: "#10B981"
  primary-light-mode: "#059669"
  primary-soft-dark: "rgba(16, 185, 129, 0.14)"
  primary-soft-light: "rgba(5, 150, 105, 0.09)"
  hairline-dark: "rgba(255, 255, 255, 0.09)"
  hairline-light: "rgba(15, 23, 42, 0.10)"
  hairline-strong-dark: "rgba(255, 255, 255, 0.24)"
  hairline-strong-light: "rgba(15, 23, 42, 0.26)"
typography:
  display: "Instrument Serif"
  sans: "Plus Jakarta Sans"
  mono: "JetBrains Mono"
rounded:
  xs: "4px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  pill: "9999px"
spacing:
  base: "4px"
  section-y: "64px"
components:
  masthead:
    borderBottom: "{colors.hairline}"
  reference-console:
    backgroundColor: "{colors.surface-1}"
    border: "{colors.hairline-strong}"
    borderRadius: "{rounded.lg}"
  cta-primary:
    backgroundColor: "{colors.ink}"
    color: "{colors.canvas}"
    borderRadius: "{rounded.pill}"
---

# Sonacast Design Constitution (Editorial Acoustic Broadsheet)

## 1. Canonical Canvas & Brand Voltage
Sonacast is built on two disciplined canvases: **Obsidian Acoustic Canvas (`#08090D`)** for dark studio listening and **Warm Archival Paper (`#F7F7F3`)** for daylight editorial clarity. **Signal Studio Emerald (`#10B981` / `#059669`)** is the single chromatic voltage and is strictly scarce: reserved for active playback indicators, active scrubbers, live stream dots, active left rail markers, and acoustic telemetry badges (`28f`). Primary CTAs use high-contrast Solid Ink (`#F5F5F0` on `#08090D` in dark mode; `#0F172A` on `#F7F7F3` in light mode) so the interface looks like a physical reference console, never a purple-blue SaaS boilerplate.

## 2. Typography Scale
| Role | Family | Size | Weight | Tracking |
|---|---|---|---|---|
| Display Hero | Instrument Serif | 44px - 70px | 400 | -0.025em |
| Editorial Section | Instrument Serif | 26px - 36px | 400 | -0.02em |
| Control Heading | Plus Jakarta Sans | 15px - 18px | 700 | -0.01em |
| Body / Meta | Plus Jakarta Sans | 12px - 15px | 400 - 600 | 0 |
| Telemetry / Index | JetBrains Mono | 10px - 12px | 500 - 600 | 0.08em |

## 3. Anti-Slop Rules
- **Don't** use `transition-all` anywhere in component classes; transition only `colors`, `opacity`, or `transform`.
- **Don't** stack symmetrical 3-column icon-badge feature grids or multi-stop gradient hero washes.
- **Don't** use pure `#000000` black surfaces; anchor dark mode on `#08090D` / `#11131A`.
- **Don't** hardcode colors inside components; bind strictly to `--bg-app`, `--bg-surface`, `--bg-elevated`, `--surface-inset`, `--border-subtle`, `--border-medium`, `--border-strong`, `--ink-solid`, and `--accent-emerald`.

