# Construct and correct a glyph

## Measure the system

Start with the project's icon wrapper, two close semantic neighbors and one glyph of similar density. Trace how they use the view box, safe drawing area, strokes or filled shapes, caps, joins, baseline and color inheritance. Inspect exported geometry in the actual renderer. In a variable font check the optical-size axis and weight the host requests.

Choose a metaphor by the action it implies. A mark for moving something into a collection should remain distinguishable from creating a collection. Test confusing neighbors in a real menu, with familiar labels, then check whether their silhouettes remain distinct at reading distance. Do not assume that a metaphor survives translation or an unfamiliar domain.

## Draw the smallest readable form

Sketch the silhouette and its largest negative spaces first. Place edges with regard to effective stroke width at the target scale. Align repeated stems, compensate curves and diagonals by eye, and simplify the junction where strokes pile up. Leave a real aperture in an open shape and a real hole in an enclosed one. Check that corners do not close at the smallest size or reveal slivers at high density.

Keep strokes editable while adjusting. For filled exports, preserve winding, masks and holes. Use each platform's required scale or an explicit small-size variant when a single path cannot serve all sizes. Match the original family on dark and light surfaces. A measured geometric center can be the wrong optical center for an arrow or a diagonally weighted mark.

## Preserve meaning across states

Keep a stable reference point through a state change. Emphasize the change without shifting the adjacent label or making two different commands indistinguishable. Use the host's semantic color, disabled and forced-color conventions. Mirror direction-dependent movement with the locale when applicable. Keep fixed-world objects, lettering, brand marks and media transport consistent with platform behavior. Inspect a mixed-direction screen.

## Deliver

Connect stable semantic names to the project's existing exports and aliases. When an icon changes meaning, introduce the correct name and review consumers before removing an old binding. Keep view boxes, variant names, current-color behavior and import boundaries intact. Inspect release artifacts inside the host.

The inventory reports declared paint, explicit stroke widths, name collisions, reused IDs, view boxes, file hashes and geometry counts. A reused ID across separate image files is a risk when inlining. A different view box or color can be intentional. The parser supports a conservative subset of local SVG and rejects active, externally linked or style-dependent constructs that cannot be represented by simple presentation attributes. Use the project's native tooling for unsupported assets. The tool is for trusted project files and is not a general SVG sanitizer. It never edits the inputs. Use a new HTML filename. Exit 0 means inventory complete, 1 means duplicate names and 2 means unsupported, malformed or incomplete input.
