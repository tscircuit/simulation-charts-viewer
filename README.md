# @tscircuit/simulation-charts-viewer

A React viewer for saved Circuit JSON simulation results. Interactive plots render as native SVG; `circuit-to-svg` handles static graph exports.

```tsx
import { SimulationChartsViewer } from "@tscircuit/simulation-charts-viewer"

<SimulationChartsViewer
  circuitJson={circuitJson}
  containerStyle={{ height: 600 }}
/>
```

Supports transient voltage/current, AC magnitude and phase, DC sweeps and operating points, scope displays, and recorded channel/eye results. The viewer uses a single light appearance.

Hover to inspect samples. Click or tap to pin or move a reading; Unpin or Escape releases it. Focus a plot and use Left/Right or Home/End to step through samples. Voltage/current and AC panes share the inspection coordinate. Wheel and drag leave the axes fixed.

The host owns application navigation, file loading, borders, and export actions.

| Prop | Behavior |
| --- | --- |
| `circuitJson` | Required saved Circuit JSON. |
| `simulationExperimentId`, `onSimulationChange` | Controlled simulation selection. |
| `acSweepView`, `onAcSweepViewChange` | `"both"` (default), `"magnitude"`, or `"phase"`. |
| `eyeDiagramId`, `onEyeDiagramChange` | Controlled eye selection; an empty ID selects waveforms. |
| `hideControls`, `hideGrid` | Hide result selectors or grid lines; both default to false. |
| `isLoading`, `error` | Host simulation status. |
| `width`, `height`, `plotHeight` | Pixel dimensions; height defaults to 500. |
| `containerStyle`, `className` | Host sizing and styling. |

The React-free `@tscircuit/simulation-charts-viewer/data` entrypoint exports `getSimulationOptions`, `getSimulationResult`, `getChannelSimulationResult`, `getEyeDiagramResult`, and `toSimulationCsv`. CSV preserves original samples and physical units.

Install a released version with `bun add https://jscdn.tscircuit.com/@tscircuit/simulation-charts-viewer/VERSION.tgz`. The host supplies React 18.2 or 19 and `circuit-json`.

## Signal integrity inspection

The optional `SignalIntegrityViewer` coordinates a PCB view, physical cross-sections, and the existing waveform/eye plots around a selected channel. Install `@tscircuit/pcb-viewer` when using the `/signal-integrity` entrypoint. Ordinary chart and data imports do not require it.

```tsx
import { SignalIntegrityViewer } from "@tscircuit/simulation-charts-viewer/signal-integrity"

<SignalIntegrityViewer circuitJson={circuitJson} sections={sections} />
```

The host supplies `SignalIntegritySection[]`: route endpoints and cross-section dimensions in millimetres, plus optional frequency-specific R/L/G/C values in SI units per metre. The viewer displays these values; it does not run extraction or simulation. Impedance and delay are labeled low-loss estimates derived from the supplied L/C values. `channelId`/`onChannelChange` and `sectionId`/`onSectionChange` support controlled selection.

The Cosmos parallel-bus fixtures follow [0hmx's TSX/core test pattern](https://github.com/tscircuit/signal-integrity-pipeline/tree/1b6355fced066d2a4a13cc6b140f6c1aec9c8fca/tests/fixtures). Core generates the routed board, ports, and fabrication stackup. Waveforms and RLGC values are explicitly synthetic display fixtures, not solver validation.

## Development

```sh
bun install --frozen-lockfile
bun start
bun run format:check
bun run typecheck
bun test
bun run test:package
bunx playwright install chromium
bun run test:browser
bun run build:site
```

Cosmos runs at http://localhost:5000. `bun run build` builds the package; `bun pm pack` creates a local installable archive. `bun run build:site` exports Cosmos to `cosmos-export` for Vercel.

Changes merged into `main` release through pver to GitHub Packages and verify the public CDN archive, following system-block-viewer.

Analog fixtures are adapted from [circuit-to-svg](https://github.com/tscircuit/circuit-to-svg/tree/8c0c6c67833fcb74fab0f2fc0626b87a59f4fd4b); their source headers preserve attribution. Channel/eye examples use generated regression recordings.
