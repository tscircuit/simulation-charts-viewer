import { expect, test } from "bun:test"
import type { SimulationSeries } from "../lib/data/types"
import {
  INITIAL_SAMPLE_CURSOR,
  sampleCursorReducer,
} from "../lib/utils/sample-cursor"

const descendingSweep: SimulationSeries = {
  id: "dc-sweep-desc",
  label: "V(out)",
  color: "#2563eb",
  quantity: "voltage",
  unit: "V",
  points: [
    { x: 5, y: 3.3 },
    { x: 3, y: 2.0 },
    { x: 0, y: 0 },
  ],
}

const ascendingSeries: SimulationSeries = {
  id: "tran-asc",
  label: "V(out)",
  color: "#2563eb",
  quantity: "voltage",
  unit: "V",
  points: [
    { x: 0, y: 0 },
    { x: 1, y: 1.5 },
    { x: 2, y: 3.3 },
  ],
}

test("keyboard navigation follows visual left-to-right order on descending sweeps", () => {
  let cursor = sampleCursorReducer(INITIAL_SAMPLE_CURSOR, {
    type: "step",
    key: "Home",
    referenceSeries: descendingSweep,
    xAxisUnit: "V",
  })
  expect(cursor.pinnedX).toBe(0)
  expect(cursor.announcement).toBe("V(out): 0 V at 0 V.")

  cursor = sampleCursorReducer(cursor, {
    type: "step",
    key: "ArrowRight",
    referenceSeries: descendingSweep,
    xAxisUnit: "V",
  })
  expect(cursor.pinnedX).toBe(3)
  expect(cursor.announcement).toBe("V(out): 2 V at 3 V.")

  cursor = sampleCursorReducer(cursor, {
    type: "step",
    key: "ArrowRight",
    referenceSeries: descendingSweep,
    xAxisUnit: "V",
  })
  expect(cursor.pinnedX).toBe(5)
  expect(cursor.announcement).toBe("V(out): 3.3 V at 5 V.")

  cursor = sampleCursorReducer(cursor, {
    type: "step",
    key: "ArrowLeft",
    referenceSeries: descendingSweep,
    xAxisUnit: "V",
  })
  expect(cursor.pinnedX).toBe(3)

  cursor = sampleCursorReducer(INITIAL_SAMPLE_CURSOR, {
    type: "step",
    key: "End",
    referenceSeries: descendingSweep,
    xAxisUnit: "V",
  })
  expect(cursor.pinnedX).toBe(5)
})

test("keyboard navigation preserves ascending sweep order", () => {
  let cursor = sampleCursorReducer(INITIAL_SAMPLE_CURSOR, {
    type: "step",
    key: "Home",
    referenceSeries: ascendingSeries,
    xAxisUnit: "ms",
  })
  expect(cursor.pinnedX).toBe(0)

  cursor = sampleCursorReducer(cursor, {
    type: "step",
    key: "ArrowRight",
    referenceSeries: ascendingSeries,
    xAxisUnit: "ms",
  })
  expect(cursor.pinnedX).toBe(1)

  cursor = sampleCursorReducer(cursor, {
    type: "step",
    key: "End",
    referenceSeries: ascendingSeries,
    xAxisUnit: "ms",
  })
  expect(cursor.pinnedX).toBe(2)

  cursor = sampleCursorReducer(cursor, {
    type: "step",
    key: "ArrowLeft",
    referenceSeries: ascendingSeries,
    xAxisUnit: "ms",
  })
  expect(cursor.pinnedX).toBe(1)
})
