# Hangar prototype

Local preview: http://127.0.0.1:3200/ (the 3D desk) and http://127.0.0.1:3200/text (the text version)

Since 11 December 2026 the 3D desk is the home page (`app/page.tsx`). The text version moved to `/text` (`app/text/page.tsx`) and is reached from the "Text version" chip; it links back with "3D version" in its menu. The old address `/hangar-prototype` redirects to `/`. Nothing has been pushed or deployed.

## What it is now

A late shift in the MRO office. The room is warm and lamp-lit; beyond the glass the bay is bright and cool, with an airliner nose-in at eye level, access steps at the forward door, a ground power cart, and an overhead crane. A soft warm wash over the desk keeps every clickable object readable; it is brighter than the wall behind it on purpose. Blinds are drawn most of the way up the window, and a hangar safety notice hangs on the board. The look and the behaviour follow https://felixrieseberg.com/ closely: baked Cycles light, a restrained interface, objects as navigation, eased camera moves, bloom and grain.

## Try it

- The frame holds still, as on the reference site. Hover an object and it lifts, with a small label by the pointer.
- Click a cartridge (or the photo ID, or the monitor). It slides out of the rack, crosses the desk, drops into the reader, and the monitor plays it. The camera moves in and the section lifts off the desk as a task card. The rack reads, top to bottom: About Me, Work Experience, Client Engagements, Personal Projects.
- The notepad and pen in front of the keyboard open Rohith's sports writing on Substack in a new tab. The same link is on the Hobbies card and in the desk index.
- The reader's lamp is dark with the slot empty and green while a cartridge is in.
- Client Engagements and Personal Projects are paged: arrows step through them one at a time, and the list under the card jumps to any of them.
- A cartridge sitting in the reader has two targets. Its small square button plays it again. Its label puts it back in the rack.
- The protein shaker (on top of the cartridge rack, with its Fitness tag) opens Fitness, the robot on top of the reader opens Hobbies, and the desk phone opens Contact. Its handset lifts when you point at it, and its display carries the words.
- Sections open as a maintenance form by default. Add `?card=paper` to the address to see the earlier ruled-paper card instead.
- Esc or "Put down the card" returns to the desk. The name in the header resets the desk and ejects the cartridge.
- On a phone held upright the desk is shown closer and cropped. Swipe sideways to look along it, tap an object to open it, and use the row of chips at the bottom for every section, the sports writing and the sound. "Text version" sits beside the name. An up-and-down drag on the window works the blinds; a sideways one pans. Phones are given a 2048-pixel copy of the desk's light map to save memory; desktops get the full 4096.
- Keys 1 to 7 open the seven sections. Tab stays inside an open card.
- The blinds work, and open nine tenths raised. Press on either window light and drag up or down; a click raises a blind, or lowers it if it is already up. B does both from the keyboard.
- The three flight instruments on the wall fly while the pointer is on the panel: left and right bank, up and down pitch, the heading turns with the bank and the altimeter winds with the pitch. Click the panel to level off and zero the dials.
- "Desk index" (bottom right) lists every section for keyboard and screen-reader use. On phones it becomes a row of chips, and the desk pans when you drag it.
- "Sound off / on" switches on synthesized desk sounds. Nothing plays until it is switched on.
- "Text version" goes to the conventional portfolio at `/text`.
- Each section has an address, for example `/#work-experience`.

## How it is built

Next.js 15, React 18, Three.js. No animation library.

| File | Role |
| --- | --- |
| `components/hangar/Hangar.tsx` | Section content, task card, navigation, keyboard, loading readout |
| `components/hangar/scene.ts` | Loads the baked scene; camera, object picking and motion, cartridge travel, the live monitor, bloom and grade |
| `components/hangar/instruments.ts` | Draws and flies the attitude indicator, altimeter and heading indicator |
| `components/hangar/content.ts` | Reshapes the shared content for the task cards |
| `components/portfolio/project-drawing.tsx` | Line drawings for the client engagements, used by both versions |
| `art-source/make-book-spines.py` | Titles, sizes and artwork of the books on the shelf (needs Pillow) |
| `components/hangar/sound.ts` | Web Audio sound effects, generated in code |
| `components/hangar/hangar.css` | All interface styling |
| `public/hangar/hangar-baked.glb` | The room, hangar and aircraft with baked light (meshopt geometry, WebP textures) |
| `public/hangar/desk-loading.jpg` | First frame shown while the scene downloads |
| `public/hangar/fonts/` | Archivo Expanded, VT323, Courier Prime, each with its SIL Open Font License |

`components/hangar/surfaces.ts` is no longer imported. It belonged to the first procedural scene, which the old `scene.ts` built and then threw away on every load. The previous versions of the changed files are in `previous-version/` at the top of the handoff folder.

Copy comes from `components/portfolio/content.ts` and `Hangar.tsx`. Since 11 December 2026 the work experience, the client engagements and the personal projects are one set of data in `components/portfolio/content.ts`, read by both this prototype and the text version at `/`, so the two cannot drift apart. The line drawings for the client engagements are shared too (`components/portfolio/project-drawing.tsx`). The text version's originals are kept in `previous-version/website/components/portfolio/`. No résumé is published or linked.

## Art pipeline

Blender is the source of truth. Run from `art-source/`:

0. Only if the shelf's titles change: `python make-book-spines.py` redraws `textures/books/` (needs Pillow). `night-shift.py` reads the list of books from that file.
1. `blender -b -P night-shift.py` reads `hangar-refined.blend` (the modelled desk, untouched) and writes `hangar-night.blend`. It replaces the old toy-scale jet and hangar with a full-size bay and one airliner; removes the dumbbell, its logbook, the stopwatch, the mug and the pinned papers; puts a row of maintenance manuals and aviation histories on the shelf; adds the protein shaker (on the rack), the desk phone, the flight instrument panel, the blinds, a second lamp at the back right, the model aircraft and the shelf light; orders the cartridges; moves the robot onto the reader; removes the window mullion in front of the aircraft; turns the glowing unlit labels into ordinary printed surfaces; and sets the night lighting.
2. `blender -b -P bake-night.py` bakes the light and exports `public/hangar/hangar-baked.glb`. `QUALITY=draft` gives a rough result in under a minute for checking changes. A final bake takes roughly an hour on two CPU cores and a few minutes on a GPU (the script picks Metal, OptiX or CUDA when present). Finished atlases are kept in `bake-cache/`, so an interrupted run resumes. When only the office changed, `REUSE=floor,hangar,equipment,aircraft,prints` skips the bay, which roughly halves the time; `REBAKE=<object names>` forces chosen printed surfaces to bake again.
3. Optional, recommended: compress the geometry.
   `npx @gltf-transform/cli meshopt public/hangar/hangar-baked.glb public/hangar/hangar-baked.glb --level medium --quantize-position 16 --quantize-texcoord 16`
4. Refresh the loading still: open `/?still` in a desktop browser. After a few seconds it downloads `desk-loading.jpg` (the home view through the same lens, monitor dark) and logs `HANGAR_STILL_RECT` to the console. Put the image in `public/hangar/` and, if the monitor moved, copy the four numbers into `--osd-x/y/w/h` in `hangar.css`.

Both scripts also run with the `bpy` Python module (`pip install bpy`), which is how this pass was made (bpy 5.3, Cycles on CPU).

Scene scale is 1 unit = 0.2 m. Node names `terminal_screen`, `cartridge_about`, `cartridge_experience`, `cartridge_clients`, `cartridge_projects`, `photo_badge`, `fitness_shaker`, `contact_phone` (with its child `phone_handset`), `hobbies_robot` and the `section` custom property connect geometry to interactions. Keep them. Three more nodes carry the things to play with: `window_blind_left`, `window_blind_right` (curtains modelled fully lowered; a vertex shader in `scene.ts` raises them, and the measurements in its `BLIND` table must match `night-shift.py`) and `instrument_panel` (a flat sheet the browser draws the dials on).

Camera shots for each section, hover behaviour and the cartridge path are tables at the top of `scene.ts`.

## Known limits

- The aircraft is a generic single-aisle twinjet modelled in code, not a specific type. Ground equipment is simple. There is one aircraft in the bay: a second one parked directly behind it read as stray parts sticking out of the first, so it was removed.
- Desk props are still built from simple shapes. The lighting and lens carry most of the realism; a modeller could now replace props one at a time without touching the code.
- Baked shadows are static. A cartridge leaves its shadow behind in the rack while it travels, and the handset leaves its shadow on the phone when it lifts.
- The phone is drawn about 30% larger than life so its display reads from the seat.
- Reflections are baked from the visitor's seat, so they do not shift with the camera.
- On tall phone screens the room is cropped and dark bands appear above and below it.
- Sound is synthesized and simple. There is no music.

## Restart

From this folder: `npm ci`, then `npm run dev -- --hostname 127.0.0.1 --port 3200`. For a production check, stop the dev server, run `npm run build`, then `npm run start -- --hostname 127.0.0.1 --port 3200`. Do not run both at once: they share `.next`.

## Asset credits

The idea of a desk you can click, and the feel of it, come from Felix Rieseberg's site, felixrieseberg.com, which the page credits in its bottom left corner. Nothing was copied from it. The book titles on the shelf are generic document names and invented histories, not real editions. Desk wood: Poly Haven Wood Table 001, CC0, Dimitrios Savva and Rico Cilliers. Fonts: Archivo, VT323 and Courier Prime, SIL Open Font License, licenses in `public/hangar/fonts`. Hangar, aircraft, ground equipment and the added desk props are original geometry generated by `art-source/night-shift.py`. No assets from the reference site are used. Office reference: Airbus A220 Airport Planning, maintenance supervisor office and documentation library.

## Checked in this pass

Type check and production build pass (`/` and `/text` both prerender). In headless Chrome with software rendering, against the production build: the loading still with its readout lined up on the monitor at 16:9 and 4:3; hover labels; a cartridge's full trip to the reader, frame by frame; switching cartridges with one returning while the next travels; all seven sections opening from keys, header, desk index and card footer; Esc and backdrop close; section addresses and tab titles; header navigation while a card is open; the name resetting the desk; reduced-motion mode; a 390 x 844 touch layout; the no-WebGL path with the scene file blocked; the sound switch.

Not checked: frame rate on real graphics hardware, how the sounds actually sound, Safari and Firefox, and a physical phone. Check those before showing it widely.
