# Trace one dataset into its views

Keep the expectation independent from the rendering implementation. Use a representative real query or a fixed, clearly labeled fixture. Normalize source rows and actual readings separately. Never derive the observed values by calling the reference calculation.

## Example with a changing denominator

Save this plan. The initial state requires a chart and an accessible table. Add another state with a restricted `include` list and another without it to exercise filter and restoration. View names can also be `export` or `detail`. For a detail containing a single entity declare that explicitly in a separate state.

```json
{
  "periods":["June"], "entities":{"hall":"circle","studio":"triangle"},
  "metric":{"operation":"ratio","factor":100,"unit":"%"},
  "tolerance":0.01,
  "states":[{"id":"all","views":["marks","table"],"total":true}]
}
```

Source rows can be a JSON array or a UTF-8 CSV. IDs are stable and unique per record. Here is the source CSV.

```csv
id,period,entity,numerator,denominator
1,June,hall,1,2
2,June,studio,9,10
```

Readings can also be JSON or CSV. Here is an illustrative complete set. The total comes from 10 divided by 12. Averaging 50% and 90% would give the wrong answer.

```csv
state,view,entity,period,value,unit,encoding
all,marks,hall,June,50,%,circle
all,marks,studio,June,90,%,triangle
all,marks,@total,June,83.33,%,
all,table,hall,June,50,%,
all,table,studio,June,90,%,
all,table,@total,June,83.33,%,
```

Run `python3 scripts/verify.py plan.json source.csv readings.csv`. Exit 0 means all declared observations match, 1 means a mismatch, and 2 means malformed or incomplete evidence. Preserve the JSON findings. The verifier rejects duplicated keys and unexpected observations. Empty numeric CSV fields and JSON null are missing. Zero is a value. Use a tolerance in the displayed unit for documented rounding or measurement resolution.

## Adapt the plan

- Each state covers all declared periods and either all entities or its nonempty `include` list. Apply that inclusion to both sides of a comparison. `total: true` requires an `@total` observation in each listed view at each period. Split states if a view omits totals by design. For separate source snapshots keep their timestamps and filter identities.
- `sum` and `mean` use a `value` column. `ratio` sums numerators and denominators before dividing. `factor` defaults to one. A zero aggregate denominator yields null. Missing records at an entity-period intersection yield null. Within an aggregate a null propagates unless `metric.nulls` is `"ignore"`. Resolve any upstream validity or population rule before using the helper.
- `entities` maps keys to encoding signatures observed on `marks`. A signature can combine shape, dash and color. Set one to null if encoding is intentionally outside the check. Verify the legend independently.
- Add `"scale":{"kind":"linear","min":0,"max":100}` to verify a common range. Each observed mark then reports `scale`, `domainMin` and `domainMax`. Log domains must be positive. Use separate plans for intentional alternate axes.
- With `"line":true` each mark observation includes `joinFrom`, the previous period connected to the current point, or null. For nulls, `marker` must be false. For an isolated value it must be true. Use true or false in CSV. Record absence explicitly after inspection. A missing record is unverified. Hidden interpolation, misleading time spacing and screen clipping need their own visual checks.

## Trace a simulation sample across hosts

Suppose a buoy moves above a fixed water datum. Freeze one run with a step of 1/60 second. At tick 120, two seconds into the run, an independent survey fixture places the buoy at 1.25 metres above the datum. Use a stable source ID such as `buoy-7`. Keep revision, step, tick origin, vertical axis and datum with the fixture. A camera move must leave height unchanged.

```json
{
  "periods":["120"], "entities":{"buoy-7":null},
  "metric":{"operation":"mean","unit":"m"}, "tolerance":0.005,
  "states":[{"id":"paused","views":["detail","marks","table","export"]}]
}
```

```csv
id,period,entity,value
survey-7,120,buoy-7,1.25
```

The mean covers exactly one source row. The tolerance allows rounding to the nearest centimetre. Adjust it to the real instrument and display resolution. Collect the scene detail value, a calibrated chart reading, the accessible cell and the exported row independently. Use the readings format above with `paused`, the four view names, `buoy-7`, `120`, the observed value, `m` and an empty encoding. Run the same verifier separately for each requested build. Capture the underlying scene transform and check its height against the datum separately. An uncalibrated perspective projection cannot establish a height in metres.

For a shared 3D sampler, keep the calculation in the project's engine-independent code and have each adapter publish the same sample identity and units. For example, compare a Godot GDExtension build with a WebAssembly and TypeScript view when both are requested. Select from the plot, return from the scene, filter away the buoy and restore it. Replay the same tick and check that selection and readings agree. Record any unavailable view. Keep the independent fixture separate from sampler output.

## Read an actual plot

In the project's E2E runner import `observeMarks` from the provided browser module and pass it to `page.evaluate`. The example assumes filled SVG circles with `data-entity`. Supply the measured tick centers and axis endpoints in viewport CSS pixels from axis labels and gridlines, separately from source data.

```js
const marks = await page.evaluate(observeMarks, {
  root: "#comparison", selector: "circle[data-entity]", state: "filtered",
  unit: "%", ticks: { June: 90, July: 180 },
  axis: { top: 80, bottom: 280, min: 0, max: 100, kind: "linear" }
});
```

Match the expected encoding to the renderer's computed fill strings for this adapter. Capture table rows, totals, missing slots, joins and export values separately. The adapter does not detect all masking, overdraw or occlusion. Do not claim a visible marker without inspecting the paint. For a native chart, map the actual painted location into its calibrated plot rectangle using the same logical units as the ticks. If only semantic values are accessible, label the geometry unverified.
