import { multipleSimulations } from "examples/data/circuit-to-svg"
import {
  type AcSweepDisplay,
  SimulationChartsViewer,
  getSimulationOptions,
} from "lib"
import { useState } from "react"

const simulations = getSimulationOptions(multipleSimulations)

export default function ControlledSelectionFixture() {
  const [simulationId, setSimulationId] = useState(simulations[0]!.id)
  const [acView, setAcView] = useState<AcSweepDisplay>("both")
  const isAcSimulation = multipleSimulations.some(
    (element) =>
      element.type === "simulation_experiment" &&
      element.simulation_experiment_id === simulationId &&
      element.experiment_type === "spice_ac_analysis",
  )
  return (
    <>
      <div
        style={{
          display: "flex",
          gap: 8,
          padding: 8,
          height: 40,
          boxSizing: "border-box",
        }}
      >
        <select
          aria-label="Host simulation"
          value={simulationId}
          onChange={(event) => setSimulationId(event.target.value)}
        >
          {simulations.map((simulation) => (
            <option key={simulation.id} value={simulation.id}>
              {simulation.name}
            </option>
          ))}
        </select>
        {isAcSimulation && (
          <select
            aria-label="Host AC view"
            value={acView}
            onChange={(event) =>
              setAcView(event.target.value as AcSweepDisplay)
            }
          >
            <option value="both">Magnitude + phase</option>
            <option value="magnitude">Magnitude</option>
            <option value="phase">Phase</option>
          </select>
        )}
      </div>
      <SimulationChartsViewer
        circuitJson={multipleSimulations}
        simulationExperimentId={simulationId}
        acSweepView={acView}
        hideControls
        containerStyle={{ height: "calc(100% - 40px)" }}
      />
    </>
  )
}
