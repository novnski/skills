# Read the decision behind the screen

Choose the problem closest to the player's. Open the linked frame and the creator's account or published manual, then test the proposed transfer against your own game. The exercises below are original design trials. The sources establish what the teams discussed or documented. They do not establish that a given arrangement will work in another game.

For an open brief, pair one example here with a conflicting solution from [the atlas](atlas.md). The [Red Dead Redemption 2 study](red-dead.md) follows one game's treatment across several modes. The [Soundings prototype](https://github.com/novnski/skills/tree/main/benchmarks/game-ui) shows two working interpretations of a single rescue decision.

## Make an expressive menu respond immediately

**Persona 5.** In the [pause frame](https://miro.medium.com/v2/resize%3Afit%3A1400/1%2AY17fcN5SpijR55XfgQMbCA.jpeg) a diagonal line organizes the words. The illustration has a strong silhouette but the active area still has a reading order. The [designers' panel, reported in translation](https://personacentral.com/persona-5-panel-concept-development-ui/) describes guiding the eye with lines and shifting emphasis with light. A [translated developer interview](https://personacentral.com/persona-5-interview-ui-design-sound-music/) describes keeping menu data resident to support fast entry.

**Apply the idea.** In an original music game, use the edge of a set list to direct the eye to the current track. On entry, place the playable choice immediately. Let the illustration finish settling around it. Use the end pose to compose the next screen. For navigation, animate the connecting mark while the destination text stays still. If memory is tight, keep the first operable state available and add secondary art later.

**Try to break it.** Enter cold, reverse before the illustration lands, then move three times quickly. Compare input time, the first frame with a correct highlight and the first frame accepting the next legitimate command. A delayed illustration is usually tolerable. An old highlight accepting the new command is dangerous. Try a reduced-motion cut with the same orientation cues.

## Find room for an instrument on the body

**Dead Space (2008).** In the [inventory frame](https://images.squarespace-cdn.com/content/v1/58acad724402437019944c82/1488663139561-TMMTG56QW77FZ9JTOBGJ/image-asset.jpeg) a body-mounted meter and a projected screen occupy different depths. [Producer Chuck Beaver](https://arstechnica.com/gaming/2008/05/guest-writer-dead-space-producer-chuck-beaver-on-story-ui/) discusses the placement of the character in the camera frame, a gauge that another worker could see, and the live inventory and map.

**Apply the idea.** In a climbing game, another climber can read a rope drum on the pack. Frame it while paying out line. Place a detailed anchor inspection in the space a free hand can reach. Preserve an alternative compact rope reading when the camera is pressed against a wall. Explain whether the character is still exposed while inspecting.

**Try to break it.** Swap shoulders, add a coat, enter a narrow chimney and put a loose strap between camera and gauge. Test the steepest view, smallest available field of view and a bright sky behind a translucent display. If the reading routinely disappears, move it or provide an equivalent persistent cue.

## Decide what earns the centre of a fight

**Returnal.** The [combat frame](https://cdn.mos.cms.futurecdn.net/PHhhH3DgQX8eih3sScp4gf.jpg) leaves large moving projectiles readable against the terrain. Health and a small map are lower down. [Housemarque's UI/UX director Johannes Koski](https://blog.playstation.com/?p=348960) explains the survival information near aim, less urgent material near the edges, and why highly vertical spaces needed more than a flat compass.

**Apply the idea.** In a fast aerial game, a single closing arc near the sight can tell a player when to release a charged shot. Move accumulated rewards to the periphery and reserve the centre hole for the actual target. On a stacked level, distinguish the floor being aimed at from the floor under the player. A flattened minimap may need a vertical section or explicit layer switch.

**Try to break it.** Approach a target underneath a bridge while a warning, bonus and cooldown all arrive. Capture before, during and one frame after release. A beautiful warning that erases the obstacle deserves a new position. Remove camera shake and flashes and prove the charge still reads.

## Let the landscape deliver a bearing

**Ghost of Tsushima.** A [map frame](https://images.pushsquare.com/fa434df42c085/ghost-of-tsushima-map-size.original.jpg) gives the player a place to think. The separate act of following a direction has a different solution. [Sucker Punch VFX lead Matt Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/) explains how environmental movement became navigation. Early terrain-following particles could disappear into rock meshes that were missing from the terrain representation.

**Apply the idea.** In a snowbound exploration game, give the traveler a distant destination and a local way to regain it, such as survey flags that briefly align with a signal. Preserve believable ambient wind. Keep the destination bearing separate from a path that can actually be walked. A trail to a bridge answers a different question from the direction of the opposite bank.

**Try to break it.** Turn 180°, enter a tunnel, disable particles, approach a vertical cliff and change the destination. Check occlusion against final scene geometry. Give the player a repeatable alternative when a cue cannot be seen. Put route truth in the game and let VFX express it.

## Choose between pointing and discrete steps

**Destiny.** A [gear screen](https://cdn.mobygames.com/screenshots/12290882-destiny-playstation-4-character-info-and-equipment.jpg) groups small objects around a figure while leaving room to compare. [Bungie's GDC presentation](https://media.gdcvault.com/gdc2016/Presentations/Candland_David_Tenacious_Design_and.pdf#page=5) explains why a free cursor enabled dense screens with tooltips. It also describes how scrolling a larger surface under the same cursor movement changed the sensation of speed.

**Apply the idea.** Give a controller two prototypes using the same set of 24 tools. One moves to fixed neighbors. The other points freely while keeping the inspected item stationary long enough to read. Compare a short adjacent move, the far corner and two successive items separated by a gap. Use identical comparison content. Preserve the current selection when switching to pointer input.

**Try to break it.** Add a tall list, long translated names, a second inventory and a tooltip at the far edge. Record overshoots, unwanted tooltip changes and reversals needed to recover. If a player cannot reliably stop at the intended item, change the pointing model or offer a discrete alternative. Painting a cursor onto a normal grid does little by itself.

## Repair a polished menu that makes people remember too much

**Hunt: Showdown.** The [developer preview](https://www.huntshowdown.com/files/wysiwyg/21b2adacf90d9c9a1e733745b4ce292f.jpg) puts a list of named arrangements beside equipment. In [Crytek's account of planned repairs](https://www.huntshowdown.com/news/developer-insight-upcoming-ui-improvements), the team discusses returning to a vertical list, showing proposed and existing loadouts together and keeping the name of the edited loadout visible. This is evidence of a design revision. It does not measure the outcome of that revision.

**Apply the idea.** In a field hospital game, compare the current kit with an incoming prescription. Align both sides by slot. Spend type size on the one changed dose, the missing supply and the cost. Keep the record identifier visible on the edit screen. Distinguish applying a preset from saving over it with accurate verbs and separate consequences.

**Try to break it.** Change a preset, take a detour through settings and return. Can the player name the destination of the next write? On a narrow display, use a pinned old value adjacent to the proposed value for each changed row. A carousel that forces someone to remember the last page restores the original problem.

## Give a quick slot stable meaning

**Factorio.** In [Friday Facts 278](https://factorio.com/blog/post/fff-278) the developers explain replacing an extra inventory with shortcuts into the primary one. The visual strip can look similar while its ownership rules have changed completely.

**Apply the idea.** Decide whether a slot means this particular object, the next valid object of this type, a recipe or a reusable action. Show the identity and current availability separately. A supply running out should leave a useful empty shortcut if the player's intention is to replenish it. A uniquely damaged tool should not silently become another tool.

**Try to break it.** Consume the final stack, acquire a replacement, sort storage, lose access to one container and switch characters. Inspect the slot label, count, focus, disabled reason and action recipient at every step. Fix the model before redesigning the slot border.

## Separate the fast reading from the deep reading

**Gran Turismo 7.** In the [race view](https://www.onpsx.de/media/images/filer_public/c6/1c/c61c9f7e-d6e5-4af2-aaa3-bacf89bb7899/galerie_granturismo7_2022_OIffPxn.jpg) the gear sits near the driving line. The [results view](https://www.gran-turismo.com/images/c/i1ao6ccZbktUxO.jpg) supports comparing sector values down aligned columns. The [official display settings](https://www.gran-turismo.com/us/gt7/manual/drivingoption/05) document separate control over race information, driver identification and the ghost.

**Apply the idea.** For a downhill bicycle time trial, show the next gate, immediate speed warning and one signed split while moving. Let the results view hold route segments, penalties and a replay cursor. A player hiding competitor names should still recognize a wrong-way hazard. Keep the same timing convention in both states.

**Try to break it.** Cross a gate while braking and trigger a record notification. Pause, resume and compare the result with the split just shown. Test an invalid lap and a tie. A polished results table cannot repair an unreadable approach.

## Keep personality when the player changes the presentation

**The Last of Us Part II and God of War Ragnarök.** Compare [a settings preview](https://www.ecigames.net/assets/images/Article-Images/Localization-Accessibility/LoU2-Accessibility.png) with [a contrast role editor](https://i0.wp.com/access-ability.uk/wp-content/uploads/2022/11/Ragnarok-High-Contrast.jpg?resize=1024%2C575&ssl=1). [Naughty Dog's documented presets](https://www.playstation.com/en-us/games/the-last-of-us-part-ii/accessibility/) combine cues across systems. [Santa Monica Studio's account](https://blog.playstation.com/2022/05/19/god-of-war-ragnarok-accessibility-features-revealed/) describes independent caption presentation, speaker and background options and directional cues for relevant sounds.

**Apply the idea.** Show the same difficult moment behind each preview. Give the player a quick start, disclose what it changes and let them refine it. Preserve custom choices on cancel. Build tone from framing, spacing, motion and icon shape so increasing text size or changing color can keep the identity intact.

**Try to break it.** Combine the largest supported subtitles, names, a direction cue, low health, a long objective and an unexpected device change. Turn the audio off. Can the player identify the speaker and hazard and still act? Restore one setting and confirm unrelated preferences survive. Verify with the intended devices and people before claiming accessibility outcomes.
