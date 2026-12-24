# AI-Powered Microsleep Detection Dashboard

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://ai-powered-microsleep-detection-t1t.vercel.app/)
[![Built with Next.js](https://img.shields.io/badge/Built%20with-Next.js-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

## Overview

A real-time, browser-based microsleep and drowsiness detection dashboard built with Next.js, React, TypeScript, OpenCV.js, and MediaPipe Face Landmarker. All video processing and fatigue scoring run locally in the browser using a live webcam feed, combining eye closure duration, 3D head pose estimation, and yawn detection into a single multi-tier alert system.

## Live Demo

- Deployed Application: https://ai-powered-microsleep-detection-t1t.vercel.app/
- Source Repository: https://github.com/NithinGJ2005/AI-Powered_Microsleep_Detection

## Features

- **Real-time Client-Side Computer Vision**: Captures webcam frames locally and processes them through OpenCV.js (WebAssembly) and MediaPipe Face Landmarker (478 3D facial landmarks).
- **Adaptive Low-Light Preprocessing**: Applies grayscale conversion, CLAHE (Contrast Limited Adaptive Histogram Equalization on an 8x8 grid), and conditional Gaussian denoising in low-light conditions, with a fast 2D Canvas fallback while OpenCV.js loads.
- **Multi-Signal Fatigue Analysis**:
  - **Eye Aspect Ratio (EAR)**: Tracks eye openness and closure duration with exponential smoothing, distinguishing normal blinks (< 350 ms) from drowsy closures and microsleep (>= 1000 ms).
  - **3D Head Pose Estimation**: Computes pitch, yaw, and roll from facial landmarks to detect sustained downward head drops (nodding off).
  - **Mouth Aspect Ratio (MAR)**: Measures sustained mouth opening (> 1200 ms) and recent yawn frequency (60-second window) to distinguish yawning from speech.
- **Weighted Fusion Scoring (0-100)**: Combines EAR, head pose, and yawning scores with compound fatigue bonuses and an immediate safety override for prolonged eye closure.
- **Multi-Tier Visual and Audio Alerts**: Synthesizes distinct alert tones via the Web Audio API (Level 1 chime, Level 2 warning, Level 3 repeating microsleep alarm) alongside live status banners, toast notifications, and an event log.
- **Live Telemetry and Overlay**: Displays real-time facial landmark contours, 3D head orientation projection, FPS, lighting condition, a raw vs. OpenCV preprocessed feed toggle, and a dual-axis Recharts trend chart for EAR and Drowsiness Score.
- **Interactive Calibration**: Allows runtime tuning of EAR threshold, alert volume, head drop pitch angle, MAR threshold, and OpenCV CLAHE preprocessing.

## Architecture and Vision Pipeline

```mermaid
flowchart LR
    A[Webcam Stream] --> B[OpenCV.js Preprocessing<br/>Grayscale + CLAHE + Denoise]
    B --> C[MediaPipe Face Landmarker<br/>478 3D Landmarks]
    C --> D[EAR Tracker]
    C --> E[3D Head Pose Tracker]
    C --> F[MAR Yawn Tracker]
    D --> G[Weighted Fusion Engine<br/>0-100 Score + Override]
    E --> G
    F --> G
    G --> H[Dashboard UI & Charts]
    G --> I[Web Audio Alert System]
```

## Detection Logic and Default Thresholds

Default values are configured in `lib/drowsinessConfig.ts` and evaluated in `lib/drowsinessScore.ts`.

### Signal Weights

| Signal | Weight | Primary Metric | Key Threshold | Duration Filter |
| --- | --- | --- | --- | --- |
| Eye Closure | 50% | EAR (Eye Aspect Ratio) | `< 0.24` | Blinks `<= 350 ms` ignored; drowsy `> 400 ms`; microsleep `>= 1000 ms` |
| Head Pose | 25% | Pitch Angle | `< -16 deg` | Sustained drop `>= 600 ms` |
| Yawning | 25% | MAR (Mouth Aspect Ratio) | `> 0.58` | Sustained open `>= 1200 ms` (60 s frequency window) |

### Compound Bonuses and Safety Override

- **Safety Override**: Continuous eye closure `>= 1000 ms` immediately sets the score to `100` and triggers the Level 3 `microsleep` alarm.
- **Compound Bonuses**:
  - `+15` points when eyes are closed and head is dropping simultaneously.
  - `+10` points when eyes are closed and yawning is active simultaneously.
- Final scores are clamped to the range `0-100`.

### Alert Levels

| Level | State | Condition | Audio Response |
| --- | --- | --- | --- |
| 0 | `awake` | Score `< 30` | None (stops active alarm) |
| 1 | `drowsy` | Score `>= 30` | Gentle two-tone chime (debounced 4 s) |
| 2 | `high-drowsiness` | Score `>= 80` (eyes open) | Repeating triangle-wave warning (debounced 2.5 s) |
| 3 | `microsleep` | Continuous closure `>= 1000 ms` or score `>= 80` with eyes closed | Urgent sawtooth alarm pulsing every 280 ms |

Additional tracking states: `no-face` (no face detected in frame) and `searching` (face detected, waiting for 3 consecutive valid frames to lock the mesh).

## Tech Stack

- **Framework**: Next.js 16.2.10 (App Router)
- **Language**: TypeScript 5
- **UI**: React 19.2.0, Tailwind CSS 4.1.9, Lucide Icons, shadcn/ui primitives
- **Computer Vision**:
  - `@mediapipe/tasks-vision` (Face Landmarker loaded via CDN WASM and float16 model)
  - OpenCV.js 4.8.0 (loaded via cdnjs WebAssembly script)
- **Charts**: Recharts
- **Audio**: Web Audio API
- **Analytics & Deployment**: Vercel Analytics, Vercel

## Project Structure

```text
.
├── app/
│   ├── globals.css              # Global Tailwind v4 styles and theme tokens
│   ├── layout.tsx               # Root layout, fonts, metadata, Analytics
│   └── page.tsx                 # Main dashboard container and state wiring
├── components/
│   ├── center-panel.tsx         # Drowsiness score gauge, EAR card, dual-axis chart, CV signal cards
│   ├── header.tsx               # Top navigation bar
│   ├── left-panel.tsx           # Webcam/OpenCV preview, mesh overlay, status banner, alerts log
│   ├── right-panel.tsx          # Calibration sliders, advanced CV tuning, start/stop controls
│   ├── settings-modal.tsx       # Settings modal dialog
│   ├── theme-provider.tsx       # next-themes provider wrapper
│   ├── toast.tsx                # Toast notification banner
│   └── ui/                      # shadcn/ui component library primitives
├── hooks/
│   ├── useDrowsinessDetection.ts # Core CV loop (camera, OpenCV, MediaPipe, trackers, canvas overlay)
│   ├── useFaceMesh.ts           # Compatibility wrapper around useDrowsinessDetection
│   ├── use-mobile.ts            # Viewport breakpoint hook
│   └── use-toast.ts             # Toast state hook
├── lib/
│   ├── audio.ts                 # Multi-tier Web Audio API alert synthesizer
│   ├── drowsinessConfig.ts      # Default CV thresholds, weights, and OpenCV parameters
│   ├── drowsinessScore.ts       # Weighted multi-signal fusion and state categorization
│   ├── ear.ts                   # Eye Aspect Ratio math and temporal blink/closure tracker
│   ├── headPose.ts              # 3D pitch/yaw/roll estimation and head-drop tracker
│   ├── opencv.ts                # OpenCV.js loader and memory-managed CLAHE/denoise pipeline
│   ├── types.ts                 # Shared TypeScript interfaces and types
│   ├── utils.ts                 # Tailwind class-merging utility
│   └── yawning.ts               # Mouth Aspect Ratio math and temporal yawn tracker
├── public/                      # Static icons and placeholder assets
├── styles/
│   └── globals.css              # Alternate stylesheet (app/globals.css is the active entry)
├── components.json              # shadcn/ui configuration
├── LICENSE                      # MIT License
├── next.config.mjs              # Next.js configuration
├── postcss.config.mjs           # PostCSS / Tailwind configuration
├── tsconfig.json                # TypeScript configuration
└── package.json                 # Dependencies and npm scripts
```

## Getting Started

### Prerequisites

- Node.js 18 or newer
- A modern browser with WebRTC (`getUserMedia`) and WebAssembly support
- A connected webcam
- Internet access on first load to fetch OpenCV.js and MediaPipe model/WASM assets from their CDNs

### Installation

```bash
git clone https://github.com/NithinGJ2005/AI-Powered_Microsleep_Detection.git
cd AI-Powered_Microsleep_Detection
npm install --legacy-peer-deps
```

### Development

```bash
npm run dev
```

Open http://localhost:3000 in your browser, allow camera permissions, and click **Start Detection**.

### Production Build

```bash
npm run build
npm run start
```

### Linting

```bash
npm run lint
```

## Privacy Note

Webcam frames are processed strictly inside your browser. No video frames or facial landmark data are uploaded to a backend server. External network requests are used only to load the OpenCV.js WebAssembly bundle (`cdnjs.cloudflare.com`), MediaPipe WASM runtime (`cdn.jsdelivr.net`), and the MediaPipe face landmarker model (`storage.googleapis.com`).

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
