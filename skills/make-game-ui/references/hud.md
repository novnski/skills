# Live HUDs and instruments

## Map attention over time

Play the same route with a clean camera and with the existing HUD. Mark the avatar, aim and interaction targets, expected enemy approach, hands, landing zone, horizon, brake point, ally and subtitle region in representative frames. These are regions that may need to stay clear. A dialogue close-up needs a different map from a chase. Include both shoulder cameras, a bright flash, a dark interior and the most crowded action. Mark any part the HUD is meant to identify.

For each signal record its owner, unit, urgency, usable action, onset, clear condition, recall and nonvisual alternative. A cue without a decision is a candidate for the journal, a later summary or removal. Design around the player's reaction time. If it is already too late to act when the warning appears, restyling the warning cannot solve the problem.

| When the information matters | Examples | Behavior |
| --- | --- | --- |
| Every action | Combat sight, current gear, active piece, turn owner | Stable reference point or consistent object. Preserve it as other layers change. |
| On deviation | Resource drop, broken tool, missed turn, severe temperature | Show the deviation and direction of change. Hold critical information until safe or resolved. Use hysteresis to prevent rapid toggling. |
| At a valid target | Pick up, inspect, speak, revive | Verify line of sight and reach. Stable target ID and verb. Clear or explicitly invalidate when control is lost. |
| While holding a mode | Scan, wheel, build, debug view | Indicate ownership and time policy. Reduce lower-priority information. Release or cancel cleanly. |
| After the action | Experience, loot, split, challenge progress | Group repeats and cap visible messages. Preserve a history of important overflow. Never push an urgent prompt off screen. |

Use an explicit priority order for each mode. A timed rescue may supersede an optional pickup, while a subtitle and its directional cue still need room. A low-urgency notification can wait. Nobody should lose the only record of an irreversible change.

## Compose by camera

- **First person.** Keep the sightline from aim to impact clear. Choose a fixed reticle, tool sight or ability indicator deliberately. Show spread, target validity and interaction range with separate marks. Avoid simultaneous hit confirmation, objective and damage text on the same point. Test hip view, aim, magnification, reload, weapon lowered and left-handed play.
- **Third person.** A shoulder pocket can hold local ammunition, status or interaction detail until the camera changes sides. Test a narrow corridor, cover, sprint and companion close-up. For a world-space prompt reserve offset from the face or hand. A marker drawn through a solid object needs an explicit directional or hidden-state treatment.
- **Exploration and survival.** Let ordinary conditions recede. Provide explicit recall and user-selectable persistent information. A rising threat should change the shape or label as well as opacity. For temperature or fatigue show trend and remaining action when useful. Distinguish a status ceiling, current reserve and recovery.
- **Stealth and horror.** Keep the source of a threat uncertain only where intended. Detection by whom, the confidence of the cue and the player's own audibility are different data. Do not promise exact enemy positions with a vague warning. Keep cancel, pause and help predictable even when the fiction suggests unreliable electronics.
- **Racing and flight.** Anchor speed, gear, braking or approach on the likely gaze axis without covering the vanishing point, apex, runway or horizon. Use stable widths and align units. Peripheral telemetry can be smaller or optional. Retain speed during views where a physical dash disappears. Defer split celebrations through steering or braking peaks.
- **Fighting and competition.** Give opposing bars a fair common scale and keep ownership clear through side swaps. Distinguish recoverable damage from permanent loss. Keep clock and round information separate from move feedback. Spectator and broadcast graphics should not leak hidden information into the player view.
- **Strategy and management.** Show selected unit, active order and consequence in distinct places. Move projected range, path conflicts and danger to the entities they describe. Keep costs, resource totals and ownership stable. A map overlay should answer one question. Make tooltip dismissal, scrolling and sorting safe while the model updates.
- **Party and co-op.** Preserve player order, labels and identities through revives, deaths, rejoin, voice state and distance changes. Use a direction or range for off-screen help. Reserve a unique focus and safe region per local player. Check whether each player can identify their own warning during simultaneous events.
- **Arcade, platform and puzzle.** Protect the expected motion path and the next piece. Retain a precise alignment cue through screen shake. Briefly dim routine totals when the subject passes under them, or move them to a stable band if it happens frequently. A new score must not displace an adjacent timer.

## Resolve the marks

**Health and resources.** A changing span conveys fraction. Pip count conveys discrete actions. A number conveys an exact cost. Use two channels when two decisions really depend on them. Define what zero, full, unknown, overheal, reserved cost and blocked regeneration look like. A lagging damage strip must never suggest the lost value is still spendable.

**Map and wayfinding.** A heading answers which way the player faces. A bearing answers where to turn. A path answers how to get there. Pick the least assistance that still supports the brief and an adjustable alternative. For a rotating map keep north identifiable. For a fixed map rotate the player. Draw inaccessible levels and vertical differences separately. Avoid an arrow that points through an impassable wall when a route is known.

**Spatial markers.** Convert a host-projected point to the final player viewport after cropping, camera aspect changes and dynamic render scale. Establish whether the point is visible, behind the camera or occluded before clamping. A negative clip W can mirror the result. Resolve direction in view space for targets behind. Provide an explicit straight-behind tie break. Intersect a ray from the relevant view centre with the inset edge, allowing for the entire icon and text. Group neighbors by direction and stable priority. Hold a slot briefly across tiny movements. Test the seam around 180 degrees.

**Prompts and actions.** When candidates overlap, keep the current target within a small release margin unless a more important action intervenes. A prompt should report the actual bound verb and icon, its hold or repeat requirement and why it is unavailable. If a target changes mid-hold, cancel the old transaction. A pickup must not unexpectedly become an attack.

## Test three versions of the same moment

Start with the ordinary view. Then force all permitted urgent layers at once, including a caption and a late objective. Finally try minimal HUD with nonessential messages hidden. At normal speed ask which action remains possible, which new fact demands it and where the player looks next. Log each visible cue at the first frame of collision. Fix the highest-cost conflict and repeat the route with normal controls.
