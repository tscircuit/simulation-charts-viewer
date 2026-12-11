import assert from "node:assert/strict"
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const packageDirectory = resolve(import.meta.dir, "..")
const directory = await mkdtemp(
  join(tmpdir(), "simulation-charts-viewer-package-"),
)
const packageJson = await Bun.file(
  join(packageDirectory, "package.json"),
).json()
const run = (command: string[], cwd = packageDirectory) => {
  const result = Bun.spawnSync(command, {
    cwd,
    stdout: "inherit",
    stderr: "inherit",
  })
  if (result.exitCode !== 0)
    throw new Error(`Package consumer command failed: ${command.join(" ")}`)
}

try {
  run([process.execPath, "pm", "pack", "--destination", directory])
  const archive = (await readdir(directory)).find((name) =>
    name.endsWith(".tgz"),
  )
  assert.ok(archive, "bun pm pack did not produce an archive")
  const target = join(
    directory,
    "node_modules/@tscircuit/simulation-charts-viewer",
  )
  await mkdir(target, { recursive: true })
  run([
    "tar",
    "-xzf",
    join(directory, archive),
    "--strip-components=1",
    "-C",
    target,
  ])
  const packed = await Bun.file(join(target, "package.json")).json()
  assert.deepEqual(packed.exports["./data"], {
    types: "./dist/data/index.d.ts",
    default: "./dist/data/index.js",
  })
  assert.deepEqual(packed.exports["./signal-integrity"], {
    types: "./dist/signal-integrity/index.d.ts",
    default: "./dist/signal-integrity/index.js",
  })
  assert.deepEqual(packed.peerDependenciesMeta["@tscircuit/pcb-viewer"], {
    optional: true,
  })
  assert.ok(!(await readdir(target)).includes("examples"))
  await writeFile(
    join(directory, "package.json"),
    JSON.stringify({ private: true, type: "module" }),
  )
  // Node loads the pure data entrypoint before any React peer is installed.
  run(
    [
      "node",
      "--input-type=module",
      "-e",
      String.raw`
    import assert from 'node:assert/strict';
    import {createRequire} from 'node:module';
    import {getSimulationOptions,getSimulationResult} from '@tscircuit/simulation-charts-viewer/data';
    const require=createRequire(import.meta.url);
    assert.match(require.resolve('@tscircuit/simulation-charts-viewer'),/dist\/index\.js$/);
    assert.match(require.resolve('@tscircuit/simulation-charts-viewer/data'),/dist\/data\/index\.js$/);
    assert.deepEqual(getSimulationOptions([]),[]);
    assert.throws(()=>getSimulationResult({circuitJson:[],simulationExperimentId:'missing'}));
  `,
    ],
    directory,
  )
  await rm(join(directory, "node_modules"), { recursive: true })
  await writeFile(
    join(directory, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies: {
        "@tscircuit/simulation-charts-viewer": `file:./${archive}`,
        react: packageJson.devDependencies.react,
        "react-dom": packageJson.devDependencies["react-dom"],
        "circuit-json": packageJson.devDependencies["circuit-json"],
        typescript: packageJson.devDependencies.typescript,
        "@types/react": packageJson.devDependencies["@types/react"],
        "@types/react-dom": packageJson.devDependencies["@types/react-dom"],
      },
    }),
  )
  run([process.execPath, "install", "--ignore-scripts"], directory)
  run(
    [
      "node",
      "--input-type=module",
      "-e",
      `
    import assert from 'node:assert/strict';
    import React from 'react';
    import {createRequire} from 'node:module';
    import {renderToStaticMarkup} from 'react-dom/server';
    import {SimulationChartsViewer} from '@tscircuit/simulation-charts-viewer';
    import {SignalIntegrityViewer} from '@tscircuit/simulation-charts-viewer/signal-integrity';
    assert.match(renderToStaticMarkup(React.createElement(SimulationChartsViewer,{circuitJson:[]})),/No simulation found/);
    assert.match(renderToStaticMarkup(React.createElement(SignalIntegrityViewer,{circuitJson:[]})),/No PCB channel simulations found/);
    const require=createRequire(import.meta.url);
    assert.throws(()=>require.resolve('@tscircuit/core'));
    assert.throws(()=>require.resolve('@tscircuit/pcb-viewer'));
    assert.throws(()=>require.resolve('transformation-matrix'));
  `,
    ],
    directory,
  )
  await writeFile(
    join(directory, "consume.tsx"),
    `
    import {SimulationChartsViewer,type SimulationChartsViewerProps} from '@tscircuit/simulation-charts-viewer';
    import {getSimulationResult} from '@tscircuit/simulation-charts-viewer/data';
    import {SignalIntegrityViewer,type SignalIntegrityViewerProps,type SignalIntegritySection} from '@tscircuit/simulation-charts-viewer/signal-integrity';
    const props:SimulationChartsViewerProps={circuitJson:[],hideControls:true};
    const viewer=<SimulationChartsViewer {...props}/>;
    const sections:SignalIntegritySection[]=[];
    const inspection:SignalIntegrityViewerProps={circuitJson:[],sections};
    const inspector=<SignalIntegrityViewer {...inspection}/>;
    void viewer;void inspector;void getSimulationResult;
  `,
  )
  await writeFile(
    join(directory, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ESNext",
        module: "ESNext",
        moduleResolution: "bundler",
        jsx: "react-jsx",
        strict: true,
        skipLibCheck: true,
        noEmit: true,
      },
      include: ["consume.tsx"],
    }),
  )
  run([process.execPath, "x", "--no-install", "tsc", "--noEmit"], directory)
  const chartsEntry = join(directory, "consume-charts.tsx")
  await writeFile(
    chartsEntry,
    `
    import {SimulationChartsViewer} from '@tscircuit/simulation-charts-viewer';
    import {getSimulationOptions} from '@tscircuit/simulation-charts-viewer/data';
    export const viewer=<SimulationChartsViewer circuitJson={[]}/>;
    export const options=getSimulationOptions([]);
  `,
  )
  const chartsBundle = await Bun.build({
    entrypoints: [chartsEntry],
    target: "browser",
  })
  assert.ok(chartsBundle.success, String(chartsBundle.logs))

  // Only signal-integrity consumers install the optional board-viewer peer.
  run(
    [
      process.execPath,
      "add",
      "--ignore-scripts",
      `@tscircuit/pcb-viewer@${packageJson.devDependencies["@tscircuit/pcb-viewer"]}`,
    ],
    directory,
  )
  const inspectionEntry = join(directory, "consume-inspection.tsx")
  await writeFile(
    inspectionEntry,
    `
    import {SignalIntegrityViewer} from '@tscircuit/simulation-charts-viewer/signal-integrity';
    export const viewer=<SignalIntegrityViewer circuitJson={[]}/>;
  `,
  )
  const inspectionBundle = await Bun.build({
    entrypoints: [inspectionEntry],
    target: "browser",
  })
  assert.ok(inspectionBundle.success, String(inspectionBundle.logs))
  console.log(
    "Packed package: Node ESM, React-free data, SSR, consumer types, and browser bundles passed.",
  )
} finally {
  await rm(directory, { recursive: true, force: true })
}
