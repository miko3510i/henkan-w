# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Henkan Lite is a lightweight browser-based tool for previewing and exporting Mermaid diagrams and Graphviz DOT graphs to PNG/SVG formats. The application works entirely in the browser without requiring API keys or external service connections.

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (port 5173)
npm run dev

# Build for production (TypeScript compilation + Vite bundling)
npm run build

# Preview production build
npm run preview
```

## Architecture

### Core Structure
- **Single Page Application**: Vanilla TypeScript with class-based architecture
- **Entry Point**: `src/app.ts` - Main DiagramApp class manages tab switching, input handling, and renderer orchestration
- **Renderer Pattern**: Separate renderer classes for each diagram type in `src/renderers/`
  - `MermaidRenderer`: Handles Mermaid diagram rendering using mermaid.js
  - `GraphvizRenderer`: Handles Graphviz DOT rendering using @hpcc-js/wasm

### Key Implementation Details

**Rendering Flow**:
1. User input triggers debounced render (300ms delay)
2. Renderer validates input and generates SVG
3. SVG displayed in preview pane
4. Export functions convert SVG to PNG/Blob for download

**Export Implementation**:
- Both renderers implement `exportAsPNG()` and `exportAsSVG()` methods
- PNG export uses Canvas API to convert SVG → Canvas → Blob
- SVG export creates Blob directly from SVG string

**Error Handling**:
- Renderers display user-friendly error messages in Japanese
- Validation happens before render attempt
- Console logging for debugging while showing clean UI errors

### TypeScript Configuration
- Target: ES2020 with strict mode enabled
- Module: ESNext with Bundler resolution
- No emit (Vite handles bundling)
- Includes DOM and Node types