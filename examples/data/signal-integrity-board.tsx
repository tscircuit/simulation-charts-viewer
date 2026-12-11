// Follows 0hmx's TSX-through-core fixture pattern in signal-integrity-pipeline:
// tests/fixtures/signal-parts.tsx and examples/routed/two-trace-board.tsx,
// revision 1b6355fced066d2a4a13cc6b140f6c1aec9c8fca.
import { Circuit, simulation } from "@tscircuit/core"
import type { CircuitJson } from "circuit-json"
import { Fragment } from "react"

const pins = { pin1: "DQ0", pin2: "DQ1", pin3: "GND", pin4: "VCC" }

/** A routed two-bit bus, with real core-emitted ports, copper and stackup. */
function ParallelBus(): React.JSX.Element {
  return (
    <board
      width={18}
      height={10}
      layers={4}
      thickness={1.6}
      fabricatorPreset="jlcpcb_standard"
      schematicDisabled
      routeRemaining={false}
      isViaInPadAllowed
    >
      {(["TX", "RX"] as const).map((name) => (
        <Fragment key={name}>
          <chip
            name={name}
            pcbX={name === "TX" ? -6 : 6}
            pinLabels={pins}
            connections={{ GND: "net.GND", VCC: "net.VCC" }}
            footprint={
              <footprint>
                <smtpad
                  portHints={["pin1"]}
                  pcbY={0.25}
                  width={0.25}
                  height={0.25}
                  shape="rect"
                />
                <smtpad
                  portHints={["pin2"]}
                  pcbY={-0.25}
                  width={0.25}
                  height={0.25}
                  shape="rect"
                />
                <smtpad
                  portHints={["pin3"]}
                  pcbY={-2}
                  width={0.4}
                  height={0.4}
                  shape="rect"
                />
                <smtpad
                  portHints={["pin4"]}
                  pcbY={2}
                  width={0.4}
                  height={0.4}
                  shape="rect"
                />
              </footprint>
            }
          />
          <via
            name={`G_${name}`}
            pcbX={name === "TX" ? -6 : 6}
            pcbY={-2}
            fromLayer="top"
            toLayer="bottom"
            holeDiameter={0.2}
            outerDiameter={0.4}
            connectsTo={`.${name} > .GND`}
          />
          <simulation.ibismodel
            componentRef={`.${name}`}
            ibisModelUrl="fixture-bus.ibs"
            ibisComponentName="FixtureBus"
            ibisPinNameToPortLabel={{
              "1": "DQ0",
              "2": "DQ1",
              "3": "GND",
              "4": "VCC",
            }}
            ibisPinNameToModelName={{
              "1": name === "TX" ? "FixtureOutput" : "FixtureInput",
              "2": name === "TX" ? "FixtureOutput" : "FixtureInput",
            }}
            ibisPinNameToReferencePortLabels={{
              "1": {
                pullup: "VCC",
                pulldown: "GND",
                powerClamp: "VCC",
                groundClamp: "GND",
              },
              "2": {
                pullup: "VCC",
                pulldown: "GND",
                powerClamp: "VCC",
                groundClamp: "GND",
              },
            }}
          />
        </Fragment>
      ))}
      <net name="GND" />
      <net name="VCC" />
      <trace
        from=".TX > .DQ0"
        to=".RX > .DQ0"
        pcbPath={[".TX > .DQ0", ".RX > .DQ0"]}
        width={0.15}
      />
      <trace
        from=".TX > .DQ1"
        to=".RX > .DQ1"
        pcbPath={[".TX > .DQ1", ".RX > .DQ1"]}
        width={0.15}
      />
      <copperpour
        name="Reference"
        connectsTo="net.GND"
        layer="inner1"
        unbroken
      />
      <copperpour
        name="Power"
        connectsTo="net.VCC"
        layer="top"
        unbroken
        outline={[
          { x: -8, y: 1.5 },
          { x: 8, y: 1.5 },
          { x: 8, y: 4 },
          { x: -8, y: 4 },
        ]}
      />
      <simulation.pcbtransientchannelsimulation
        name="Parallel bus"
        bitRate="400Mbps"
        duration="40ns"
      >
        <simulation.pcbdriverreceiverchannel
          name="DQ0"
          driverRef=".TX > .DQ0"
          receiverRef=".RX > .DQ0"
          pattern="010110100101"
        />
        <simulation.pcbdriverreceiverchannel
          name="DQ1"
          driverRef=".TX > .DQ1"
          receiverRef=".RX > .DQ1"
          pattern="101001011010"
        />
      </simulation.pcbtransientchannelsimulation>
      <simulation.eyediagram
        name="Receiver eye"
        simulationRef="Parallel bus"
        startTime="5ns"
        endTime="37.5ns"
      />
      <simulation.eyediagram
        name="Late receiver eye"
        simulationRef="Parallel bus"
        startTime="20ns"
        endTime="37.5ns"
      />
    </board>
  )
}

/** Build realistic inputs without a parts service, SPICE process or vendor files. */
export async function renderSignalIntegrityBoard(): Promise<CircuitJson> {
  const circuit = new Circuit({ platform: { partsEngineDisabled: true } })
  circuit.add(<ParallelBus />)
  await circuit.renderUntilSettled()
  const circuitJson = circuit.getCircuitJson()
  const errors = circuitJson.filter((record) => record.type.endsWith("_error"))
  if (errors.length) throw new Error(JSON.stringify(errors))
  return circuitJson
}
