# Arcade art sources

The turnarounds, scenery and sprite sheets below were created with the built-in ImageGen tool. Each filename links to the shipped asset. PNG originals were converted to WebP with Sharp where appropriate.

## Rebuilding the 3D art

The Blender 5.1 scripts under [tools/blender](../../tools/blender/) use the reference sheets for proportions. The geometry, materials, armatures and animation curves are authored in Blender. Each script writes a fully editable project to `.wrangler/models/` and exports its animated GLB to the game. Include `-- --render` for the five Cycles review angles. Run from the repository root.

```sh
blender -b --factory-startup -P tools/blender/striker.py -- --render
blender -b --factory-startup -P tools/blender/brood.py -- --render
node tools/blender/pack.cjs nova-striker/assets/striker.glb nova-striker/assets/brood.glb
```

The optional packing step uses the glTF Transform 4.5.1 packages listed in the script. The checked-in [fighter](nova-striker/striker.blend) and [interceptor](nova-striker/brood.blend) retain studio materials and separate parts. The game exports combine rigid parts into one skin and two vertex-colored surfaces per ship. The GLTF loader and its utilities in `src/vendor/three` come from Three.js r185 and use the same r185 modules already bundled in Zephyr Circuit.

## Image prompts

### [docs/art/nova-striker/turnaround.png](../../docs/art/nova-striker/turnaround.png)

Source sprite in `nova-striker/assets/ns_player01.png`.

Use case: stylized-concept. A beautifully precise orthographic model sheet for a Blender arcade starfighter inspired by the supplied original Nova Striker top sprite. Landscape 3:2, four equal quadrants, large isolated views on a neutral dark slate studio backdrop. Top left exact TOP plan, pointed nose straight up. Top right exact side elevation, nose left. Bottom left exact FRONT looking at nose. Bottom right exact BACK looking into engines. Show the exact same vehicle, identical markings, orientation-appropriate fixed wings deployed in all four. No text, no UI, no labels or grids. Match reference silhouette closely, broad swept delta wings with twin gun barrels mounted in each outer wing pod, a tapered ivory ceramic armored fuselage, long faceted sapphire turquoise glass canopy, twin cylindrical engine nacelles with luminous cyan circular exhausts, crisp blue racing stripes, tiny hot tangerine accent panels at wing tips, dark gunmetal undercarriage, no landing gear. Two short canted blue vertical fins toward rear on engines. Premium hard-surface 3D game art, refined, chunky separable beveled pieces, readable and iconic, ambient occlusion, soft photographic studio lighting, no smoke, no trails.

### [docs/art/nova-striker/brood.webp](../../docs/art/nova-striker/brood.webp)

Source sprite in `nova-striker/assets/ns_enemy_fighter.png`.

Use case: stylized-concept. Blender miniature turnaround of an original alien scarab interceptor based on this supplied game sprite. Landscape three-view sheet, 3 equally sized views on one line: exactly FRONT looking into its curved pincer jaws, SIDE, BACK. In each view the ship points horizontally, no tilt, no perspective. Above each a faint pool of warm studio light on a matte slate background. It is a living flying ship with an oval body of layered, iridescent deep green beetle armor with fine burnished brass edging, one glossy red almond eye on its dorsal surface, a smaller glowing gold-red sensor on its face. A single pair of swept curved sickle claws and a pair of small tusks point forward. Compact, elegantly segmented hard surface design, dramatic readable silhouette, smooth bevels. Stylized AAA 3D render, no labels, no typography, no diagrams.

### [nova-striker/assets/orbit.webp](../../nova-striker/assets/orbit.webp)

Use case: illustration-story. Landscape 3:2 full bleed in-game parallax background painting for a premium sci-fi shoot-em-up. A vast, almost black indigo expanse of negative space, with gauzy streamers of luminous peacock blue and soft ultraviolet nebula dust along the outer edges, minute ice-blue stars. At the far bottom RIGHT edge only, a striking crescent of a gigantic eclipsed exoplanet with an electric cyan atmospheric rim and thin orbital rings that trail off screen, copper city lights in the night side. Warm peach sunlight from just outside the frame. One little distant dusty purple moon at top left. Cinematic, sophisticated brushwork, exceptional atmospheric depth and sense of scale. Center 65% stays deep dark navy blue with subtle wisps for gameplay. No foreground objects, absolutely no spaceships, no asteroids, no text, no graphics, no interface.

### [core-crisis/assets/deep-mine.webp](../../core-crisis/assets/deep-mine.webp)

Use case: illustration-story. Cinematic game vista. 16:9 landscape illustration for an arcade mining platformer, a vast subterranean industrial science fiction mining cavern at twilight with small maintenance platforms, towering gantry cranes, ventilation ducts, cage lifts, steam plumes, a distant glowing amber furnace far below. Giant clustered luminous aquamarine crystals growing out of rocky walls on edges. Deep layered atmospheric perspective, strong silhouettes, painterly stylized cartoon game background with detailed inked edges, deep midnight navy and petroleum teal with amber sodium lights. Relatively low contrast and empty in central action area, rich detail concentrated along left, right and top. No nearby platforms, no foreground, no people, no robots, no text, no UI. Full bleed.

### [aurora-tower-defense/assets/northern-pass.webp](../../aurora-tower-defense/assets/northern-pass.webp)

Use case: illustration-story. Gorgeous fantasy game landscape, cinematic 16:9 wide frame. A northern woodland high up among the mountains, at blue hour, underneath giant translucent painted arcs of turquoise and lavender northern lights. Snowy jagged mountain ridges and far below, tiny lanterns of a twisting river valley. Framing the far left and right foreground are deep shadowy fir silhouettes and big clumps of cut ice crystals that glow from within. One ornate blue crystal watchtower with lit lantern windows on a crag at the far upper left and another tiny tower at far right. Center is open atmosphere, leave the central 60 percent quiet for a game board. Artistic hand-painted fantasy gouache, superb rich color and layered lighting, premium tower defense game background. No letters, no UI, no borders, no people, no logos.

### [aurora-tower-defense/assets/meadow.webp](../../aurora-tower-defense/assets/meadow.webp)

Use case: stylized-concept. Landscape 3:2 top down terrain texture for a 2D fantasy tower defense game, seen perfectly from DIRECTLY OVERHEAD no perspective, full bleed. An open smooth carpet of deep muted blue-green alpine meadow grass, tiny brush strokes, scattered micro patches of soft moss, scattered flat small slate pebbles and star-like little white flower tufts. Outer corners have tiny frosted fern sprigs and little glowing mint blue crystal chips nestled in grass. Soft pools of cool light, light frost dust, rich hand-painted gouache texture and subtle variations of teal, petrol green, blue slate, realistic vegetation at miniature scale, quiet midtones and low contrast throughout for sprites. The texture must fill the entire image. No buildings, no big features, no paths, no trees, no water, no grid, no text, no UI, no sky or horizon. Premium 2D video game art.

### [aurora-tower-defense/assets/sentinels.webp](../../aurora-tower-defense/assets/sentinels.webp)

Use case: stylized-concept. A transparent background production game sprite strip, three different small fantasy defense towers. Very wide 3:1 image, three equal square cells touching side by side, a single centered, fully visible object in each cell occupying 85% height, identical scale and baseline, generous padding, no cropping. No text, no labels, no borders, no ground, no floor, no cast shadows. Each is a squat detailed fantasy magic turret viewed from slightly above with visible circular base, made of carved layered midnight blue stone with gold metal trim and brightly colored crystals. First on left: a small chunky brass and dark stone battlement with one luminous spherical golden sun orb in a gold claw cradle above it. Middle: Frost tower, icy blue stone stump topped by a cluster of three tall glowing cyan ice crystals. Third on right: a dark purple gothic tower with a magenta luminous spear-shaped crystal with two sharp golden horns on the sides. Highly polished hand-painted game icon style, dramatic contrast with bold large forms readable at 56px, strong dark contours, super crisp, layered rim highlights, balanced highlights, colors rich, three distinct silhouettes. Transparent background.
