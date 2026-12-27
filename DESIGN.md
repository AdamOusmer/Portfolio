# Design system

Everything belongs to one painted lake at first light. Interface elements behave like the water: they rise, settle and never bounce. The menu glass is the one exception: it stretches and settles like liquid.

Radii, motion, fonts and page widths live in `src/ui/styles/tokens.css`; shared classes (`.links`, `.label`, `.roll`, `.surface`) live in `src/ui/styles/base.css`. Colours live in `src/palettes/firstlight.ts`, and nowhere else. Reusable components (`Button`, `MenuButton`, `Link`, `Links`, `PaintedLight`, `Clouds`, `Cover`, `PostCard`, `CopyAddress`, `Lake`, `drawings/*`) live beside them in `src/ui/`. The page styles, the shaders (`#pragma palette`) and the paintings all read that file. After changing `sky`, `cloud`, `letters`, `water` or `button`, run `~/.claude/shared-chrome/run bun run repaint`.

## Light

Every page has the home page's light: a low sun with its glitter on the water, and where it fits a lamp of its own (the name on Home, the flowers on Projects).

- Every lake ripples under the small boat, a finger or a click (`stir.ts`, `ripples.ts`, `rings.ts`), the footer's too. Only the small pictures of the blog do not.
- `src/scene/sunlight.glsl` draws the sun and its column on every lake but the home page's: Contact, Blog, the footer, 404, Journey and Projects. `sun` in `src/clouds.ts` places it. Paintings with a subject in the middle have none, or it would shine through the subject.
- Large pale titles over dark water glow softly with `--shine`, or `--bloom` when they can be underlined, because a text shadow also draws a hidden underline. A name that rises from behind an edge needs room in its clip for the glow, and never `--bloom`: a filter made the project name the largest paint and cost 24 points in Lighthouse. Covers in the blog list have `--aura`. All three come from the palette. Dark titles never glow.
- Light is added so that nothing turns flat white. Never rays, particles or a halo around clouds.

## Colour

First Light: a pale sky over deep water, with the strong colour (cobalt, violet, rose) where they meet. Each picture runs from nearly white to nearly black. All pale or all dark looked like something was missing.

| Token | Use |
|---|---|
| `--paper` | Page background |
| `--ink` | Text, focus ring |
| `--quiet` | Dates and secondary text |
| `--accent` | Dates on the path. Rose, the only accent. Never links, hovers or article text |
| `--sky-ink`, `--sky-accent` | Text and dates over the pale sky: anything above the horizon |
| `--sheet-*` | The same roles on the pale shore where articles are read |
| `--line` | Dividers |

Long reading happens on the pale brushed sky, below the painted lake that opens the post, never on the deep water. Titles, cards and short text stay on the water.

## Type

- Large titles: Luzir Display, `var(--display)`, weight 400, letter spacing -.02em (-.03em for the hero name). That means the name, page titles, project and post titles, and section titles in articles. Its thin strokes disappear when small, so nothing under 26px uses it.
- Everything else: Luzir Studio, including small headings, the step names on the path and the opening sentence of an article. Text people read is at least 17px.
- Both are open licence (OFL) and served from `src/assets/fonts`.
- Luzir Studio has one weight. Weights 500 to 700 come from Outfit, for emphasis and small labels only. It has no italic, so the browser slants it.

## Corners

Every corner is a squircle. Browsers without `corner-shape` get a matching round corner. Use a token, never a number. Buttons are the one exception: they are pills.

| Token | Use |
|---|---|
| `--corner-s` | Inline code, focus rings on links |
| `--corner-m` | Colour swatches, code blocks |
| `--corner-l` | Covers, images, panels |
| `--corner-screen` | Top corners of project screenshots |
| `--corner-pill` | Buttons |

## Buttons and links

- `<Button>` (`src/ui/Button.astro`): a pill painted with the clouds' brush, coral from the left and blue from the right around a white center. It is a link when it has `href`. `--height` sets its size. On hover a white light slides to the pointer and stays inside the button: no outer glow, no crisp lines.
- `PaintedLight.astro` holds the painted surface and its light. The paint is baked by `studio/button`.
- Pointing at a link never changes its colour, and `--accent` is never used for a link or its current state. There are three answers, all in `src/ui/styles/base.css` and `src/ui/Link.astro`. Do not write a hover of your own.
- `<Link href>`: a link on its own or in a sentence. It has a faint underline that becomes solid. Links in articles look the same without the component. A large title that is a link, such as a post's, wraps its words in `.label` and only shows the line on hover.
- `<Link href arrow="on">` and `arrow="back">`: leads on to another page, or back to the one above. No underline; the arrow glides 4px.
- `<Links label links>`: a row of links. For any other list, put `links` on its container and `.label` around the words. The others fade back to half. The current one has a solid line.
- Lines fade in. They are never drawn from one side.
- `.roll`: swaps one label for another, as in Menu/Close and Copy address/Copied.

## Menu

- One Menu button, top right, on every page. It never hides, and it is the only navigation in the header. Page links belong in `pages` in `src/links.ts`.
- While it is open the page behind darkens slightly (`.dusk` in `src/components/Header.astro`).
- The button is `<MenuButton controls="menu" />` (`src/ui/MenuButton.astro`), built on `<Button>`. It holds its size, its focus ring and the Menu/Close label, and follows `aria-expanded` and `--opened` (0 to 1) from whatever it opens. When opened, its paint stretches with the glass and breaks up along its brush strokes, from the label outwards, until the small painted lake is clear. Closing paints it over again. Paint and lake never cross-fade: that turns grey (`src/scene/pane.ts` for the shape, `src/scene/cove.frag` for the paint and glass). The button stays still under the pointer, and links get no glass highlight: the pointed link shifts slightly and the others dim. The page behind stays visible, darkens slightly and does not scroll.
- Links sit under the waterline. Each has a drawing that rises from the water when pointed at. The current page shows its own drawing and has a line under it. Pages are matched to drawings in `Header.astro`.

## Clouds

- Every cloud on the site comes from `<Clouds shape="lake" />` (`src/ui/Clouds.astro`). Never place a painted sky as a plain image. A scene with its own canvas, like the hero and the menu, draws them with `createClouds` from `src/scene/clouds.ts`.
- `shape` is a name in `src/clouds.ts`, which pairs each painting with its two maps. For a new shape, add its scene to `studio/clouds` and bake its `-flow` and `-light` maps.
- `twirl={false}` keeps the brush strokes still. They turn on the home hero and the contact page only.
- `water` picks what runs below: `calm`, `harbor`, or `none` when another scene draws it.
- Light passes between the balls of every cloud: white in front, pale blue in the fold behind. Usually two places at once and never more than three, each fading in and out over 11 to 16 seconds. `spread` and `glow` in `src/clouds.ts` tune it per painting: pale clouds with small balls need more. Never a halo in the sky (`src/scene/gleams.ts`, `light.frag`).
- Strokes stay soft and close to the cloud's own colours. Strong contrast or thin bristles read as blinking.
- Under reduced motion the clouds hold still and unlit.

## Markup

- No `data-*` attributes. Hooks and states are classes, or ARIA when there is a fitting one. Scripts import values from the same files as the markup.

## Drawings

- Each drawing is a component in `src/ui/drawings`: `Owl`, `Mountain`, `Lighthouse`, `Quill`, `Boat`. All of them wrap `Drawing.astro`, which holds the shared styles and props.
- Use one anywhere with `<Owl width={300} />`. Add `afloat` to cut it off at its waterline.
- For a new one, paint it in `studio/menu`, save it in `src/assets/drawings` with its waterline on the bottom edge, and copy `Quill.astro`. `bob`, `rock` and `lamp` set how it moves and shines in the menu.

## Cursor

- The system cursor always stays. A small paper boat (`Follower.astro`, `src/layouts/follower.ts`) sails behind it and boards links, titles and filled buttons.
- On the water of the hero, the projects and the path the ripples come from this boat, never from the cursor; a click sends out one ring. Elsewhere it has a drawn wake, near white over dark and navy over light: a backdrop filter reads what is behind it, paintings included. On touch the finger stirs the water. Scenes get this from `createStir` (`src/scene/stir.ts`) and draw it with `lean.glsl`.
- Every painted boat on a page is `drawings/Boat.astro`. Do not import `boat.webp` anywhere else. Boats are never modelled in 3D.
- It is part of `Layout.astro`, so every page has it, the blog list included, unless it passes `follower={false}`, as the articles do. The router carries the same boat from page to page (`transition:persist`), so it sails on while pages change. What is carried is set up with `onVisit`, everything else with `onPage` (`src/crossing/page.ts`).
- In articles, on windows of 800px and wider, it sails along the right edge of the window instead, turned on its side over a small swell of water that fades out along the edge (`Coaster.astro`, `src/layouts/coast.ts`). It goes from top to bottom as the page scrolls and never follows the mouse there. Under reduced motion it moves with the page, without swaying. The blog list and narrow articles have no boat.
- The hull and its shadow are `Skiff.astro`, shared by the small boats.
- On the contact lake and in the footer (both `harbor.ts`) it shares the water with the big boat, and the ripples come from whichever of them sails. A click sends out one ring (`rings.ts`, drawn by `wash.glsl` with the same numbers, tested). The big boat must never move before the ring is seen to touch it: then it lifts, rolls away and sends a small ring back. Sailing past carries it along (`hull.ts`).
- It waits for nothing: not the opening, nor any scene. It comes first in `Layout.astro` so that its script runs before the others.
- It stays in sight and under the mouse while pages change, above the crossing. Its box is 1px wide and high: at zero the browser scales its picture to nothing during the change.
- It sails above everything, the open menu included, and boards the menu's links. It fades out while someone reads or types.
- Without a mouse (`src/layouts/drift.ts`), scrolling carries it along the bottom of the screen, from left to right through the page. It sails on top of any text or navigation there, and a tap on a lake calls it over. It never takes a tap, and it hides while the menu is open, someone types, or it rests on text. The last pointer used decides which way it behaves.
- Under reduced motion it is off with a mouse, and moored where the page opens without one.
- It casts a soft navy shadow at its waterline and a faint one around the hull, never black. The waterline shadow tightens when the boat sits on a link, and always touches the hull.

## Projects page

- `/projects/` opens on the "Projects" header and all the projects at once, turning around the flowers of Luzir's contact page (`src/scene/garden/`, `src/styles/garden.css`). The flowers grow from a painted bank of cloud on the calm lake, and everything stands in the same water.
- The flowers are a live 3D model covered in brush strokes. Each stroke is fixed to its petal, so the paint turns with the flower, and stops where the petal ends: strokes that run past the edge look like fur. `flowers.ts` lays the strokes, `flower-light.glsl` colours them.
- The page fills the screen, has no footer and never scrolls. The wheel, a swipe either way, dragging and the arrow keys turn the ring one project at a time, without an end (`stride.ts`). A chosen project turns to the next one the same way.
- At most five projects stand in the ring. With more, the others wait under water and change places behind the flowers. `carousel.ts` holds where everything stands, with tests.
- Every project's name is in the row at the bottom, one press away. A long row fades at its ends and follows the ring. A far project comes up right away instead of after all those between.
- Choosing a project brings it forward while the flowers step aside and the others sink. Each has its own address (`/projects/#bolota`), and Back, Escape and "All projects" return to the ring.
- Projects are a content collection, one Markdown file each in `src/content/projects/`, in their `order`. The first paragraph says what it is, the others are quieter. `picture` is a screen or a painting, 1.6 wide for 1 tall. The page, the home page and the row of names all follow from these files. bolota's faces are live once it stands in front.
- The sun's light lies on the lake behind the bank.
- The flowers are the lamp of the scene. Light runs around their lips and spreads a soft halo, and the edges of the screens and the top of the cloud catch it. Keep the petals readable: light belongs on the edges, never over the whole flower, and never as rays.
- A few faint specks fall from the petals (`pollen.ts`). They should barely be noticed. No butterflies, and no bright or thick particles: both were rejected.
- The cloud and the water sit low on the page, so the flowers have the height. The water is only as deep as the words under it (`shallow` in `garden.ts`) and rises for a chosen project, whose text is longer.
- A stroke fades in and out as its petal turns or covers it, never at once (`dab.vert`, `dab.frag`): with a hard yes or no, strokes near a fold or on a stem blink while the flower sways.
- The bank is two layers of the same painting (`bank.frag`), and the stems stand between them, so the flowers grow out of the cloud and not from behind it. The cloud rises a little around each stem, follows it as it turns, and takes the light of its flower.
- The cloud moves, but never much: its layers drift and breathe slowly, a pixel or two a second, and part a little when the ring turns. It should be felt more than seen.
- Each stem ends under its own cup, so its foot stays inside the cloud while the flower turns.
- The cloud lies down on the water in a band of mist (`lake.frag`). It must never end in a straight cut at the waterline.
- Each flower turns on its own stem as the ring turns, a little apart in time (`stand` in `flowers.ts`, `spinRates` in `garden.ts`). The three never circle around each other: that was rejected.
- The flowers are repainted only as often as they visibly move, because they are most of a frame's cost.
- The clouds come from `createClouds`, with their strokes still. Without WebGL, with reduced motion, or on a very short screen, the projects stack one after another.

## Journey page

Called Path until 2026-12-23. Its files keep the old name (`src/components/path/`, `src/content/path/`).

- `/journey/` is one mountain in the lake (`src/scene/walk/`, `src/styles/walk.css`). The way winds around it, always the same way round, and each step is half a turn after the one before. From the front, where the page starts, all of them show, left and right in turn.
- The steps are a content collection: one Markdown file per step in `src/content/path/`. The file name is the address (`/journey/#ivado`), `from` puts it in order, `until` is a month or `now`, `shape` picks its folded paper (one file per drawing in `src/scene/paper/drawings/`, listed in `shapes.ts` and used by Home and Journey alike), `links` are the quick links under the words (GitHub, website, post), and the text is what the visitor reads. A new file adds a stop, and the way makes room for it. `links` holds Adam's own work only (code, site, article), never the website of a school, an employer or an event.
- Every step stands on a ledge that juts out of the rock, so no paper is ever cut off by the mountain, whichever way it faces (tested). With more than six steps the papers get smaller.
- Between two steps the view stands back from the rock and comes close again, and the words wait until it has nearly arrived.
- The walked part of the way is rose. The part above the last step stays white and runs into a cloud: the climb is not over. While climbing, the papers of later steps are not shown yet.
- Like Projects, the page fills the screen, has no footer and never scrolls. One push of the wheel or trackpad, one swipe or one arrow key is one step, however hard the push is (`climb.ts`, with tests). No step may be skipped by scrolling. The names, the papers and the row at the bottom go straight to a step.
- The view goes round the mountain with the visitor: the step they reach is always on the right edge of the rock, with its words over the open sky beside it. The sun stays on the right and the painted sky passes behind, mirrored every half turn, so the light is the same at every step. The horizon never tilts: the lens shifts instead (`stance.ts`, with tests).
- While someone climbs, a bank of cloud lies under them and carries the names. On an upright screen it also carries the words.
- It ends on the whole mountain again, beside the tools: plain names, no logos, no cards, no lanterns.
- The mountain is a live 3D model covered in brush strokes, like the flowers: `mountain.ts` shapes the rock, cuts the way and lays the strokes, `slope.glsl` colours them. It is only repainted when the view moves, smaller while it turns and in full once it rests. At rest only the paper of the step is redrawn.
- The menu drawing is this same mountain in broader strokes (`studio/menu`). Its clouds come from `studio/path`.
- Always daylight.
- The mountain's light is in its strokes (`slope.glsl`): warm on the faces towards the sun, blue away from it. Never a glow laid over the rock: a shining way with lit rock beside it was tried and rejected, because it turned the paint into fog.
- The mountain stands in the lake, not on its edge. Look at it from a little above (`horizon` over `up` in `stance.ts`), so that the shore curves in front of the far waterline. The foot of the rock is wet and dark (`soaked`), water laps along it, and its shadow falls forwards on the lake (`shadeAt`). Without all of these it seemed to float. The sun is behind it, so its column never shows where the mountain is mirrored.
- In a step the sun stands low behind the clouds, which catch its light. It never lies under the words.

## Phones

- Every scene takes its resolution from `createFidelity` (`src/scene/fidelity.ts`): at most 1.1 million pixels on a phone (2.2 million for a scene with fine outlines), fewer only when frames really come late. No scene keeps its own rule.
- A lake wider than the window is only drawn where the window shows it (`crop.ts`), and the loading page is told which part that is.
- The finger comes first. Phones scroll by themselves and never load Lenis, and nothing may add a `touchstart`, `touchmove` or `wheel` listener that is not passive to a page that scrolls: the browser would wait for it before moving.
- A scene draws nothing while it is off screen (`waits`). It holds still while the menu unfolds, and draws every other frame while the menu is open or folds, or while the page scrolls. The name on Home keeps every frame while it sinks, because it follows the finger.
- The bars of a phone's browser never resize a page. iOS reports a `resize` for every step of their slide, so answer it through `onResize()` (`src/layouts/steady.ts`), which waits until they stand still, never through `resize` itself. Some browsers other than Safari also change `svh` and height media queries on every step, which made every scene start over. Write heights as `calc(100 * var(--svh))`, never `100svh`, and use `--low` and `--short` (upright windows up to 800 and 700px high) instead of a height media query. The same file holds all three from the first touch until the phone turns or the page changes. Scripts that place something by scroll distance use `steadyHeight()`, not `innerHeight`. What only follows the scroll runs on the scroll timeline, like the frame of Home, and falls back to a script.
- On an iPhone the page fills the whole screen, and `src/ui/styles/edges.css` holds every rule for it. Safari draws a page behind its bottom bar only as far as the page itself reaches, and cuts `fixed` and `sticky` parts off above the bar. So a scene goes on for `--behind` below the window, its words and buttons stay above that, and its composition keeps to the window (`below` in `stance.ts`). Nothing can be painted behind the clock: that strip takes the background colour of the root, `--strip`, which matches the top of each scene, and the scene fades out of it. Below the end of a page the same colour shows, so it changes to `--foot` halfway down. A page's own background is therefore an image over that colour, never the colour itself. Safari also cuts the pictures of a page change off above its bar. So on iOS the next page is not pictured: it lies there in full, and the boat takes away a picture of the last page (`page` in `Crossing.astro`). That picture is never taller than the window: `depart()` makes the page scroll inside `body` while it is taken, clips it with `clip-path` and hides what lies below the window. Without that clip an iPhone crosses at 10 to 30 frames a second instead of 60, even with `overflow: hidden`. Behind the bar `.crossing-foot` carries the last page on: `strip.ts` paints its sky, covers and scene there, without words, because one plain colour shows as a bar. `--morning` is not the colour of the pale sky, which is blended and lighter: ask `skyAt()`, and behind the clock the root goes from the last colour to the next (`tide` in `edges.css`), always at the pace of the page below it: with a clock of its own it shows as a light band that darkens late.
- Starting a scene is heavy. Ask `rested()` (`gliding.ts`) between its pieces, so that it waits for the page to stand still.
- While something moves, write styles but do not read the layout. The menu measures once (`places`), and the boat reads the page once per scroll (`look`).
- Arriving must not freeze: pictures are decoded from files, not from the page's images, shaders link early or aside, and brush paths are traced in a worker (`tracer.ts`).
- The look and the motion are the same as on a computer.

## Loading

Every page scores at least 99 in Lighthouse's performance test, also on the plain preview (`bun run preview`), where every file arrives at once and the estimate is lowest. Run each page three times.

Nothing repaints for no reason. At rest a page has no style or layout work at all: pause CSS and SVG animations that nobody can see, even at `opacity: 0`, because they still lay the page out in every frame. What stands on a lake is painted 30 times a second while it only sways, and in every frame while it moves; the water always moves in every frame.

- A page paints first in its final layout. When a scene changes the layout, an inline script adds `live` before the first paint, under the same conditions as the scene's own start.
- `fresh` is on the page until its first paint. Pictures behind the loading page, brush textures and the bold font wait for it to go. Never let it change the layout or hide something that stays visible.
- One picture per page has top priority (`main` on `Clouds`).
- Paintings are encoded as `encoding` says and never wider than the scene draws them (`src/clouds.ts`).
- The `-core` fonts hold the Latin letters and signs the site uses; the full files load only for others. After changing a font, make its core again: `pyftsubset <font>.woff2 --flavor=woff2 --notdef-outline --glyph-names --unicodes=<the core range in Layout.astro> --layout-features=kern,mark,mkmk,ccmp,liga,calt,clig,rvrn,locl,lnum,tnum,onum,pnum`. Without `--glyph-names` small text draws differently.
- Meshes and brush strokes are made in a worker (`grow.ts`).
- Styles are inside the page, and small shared scripts are in two files (`astro.config.mjs`).

## Motion

| Token | Use |
|---|---|
| `--quick` | Colour and press |
| `--calm` | Hover, label rolls, page transitions |
| `--slow` | Things arriving |
| `--ease-surface` | Anything arriving or answering the pointer |
| `--ease-glide` | Anything crossing the screen |
| `--ease-drift` | A picture that travels between two pages, over 1 s: it sets off and settles softly |

- `.surface` brings text up from below; `--order` staggers it by 80ms.
- Do not hide content until it is scrolled to.
- The browser's scroll bar is hidden on every page (`base.css`).
- `--calm` and `--slow` are zero under reduced motion.
- The opening, the menu and the boat have their own timing because they follow the scene.

## Between pages

- `ClientRouter` changes the pages, and a paper boat sails across the water and draws the next page behind it (`Crossing.astro`, `src/crossing/`). It leaves short flecks of water that spread and fade, never two solid lines.
- The boat sails on the waterline of both pages: `--shore`, plus `--tilt` where a scene moves it. It leaves at once, from outside the window, and never stands still: a waiting boat looks like loading. The scripts of the next page start two frames later (`letSail`), while the boat is still coming in. Until its scene is painted, the page shows the picture under it.
- While the boat crosses, only `transform` moves, so that the graphics chip does the work and a busy page cannot hold the boat back. Never animate a mask: phones paint it again on every frame. The brushed edge is one still mask (`pane.webp`, baked from the wake by `studio/crossing/bake.mjs`) on a pane that moves, and the picture inside moves back by as much. The trail is drawn on a strip along the waterline and knows the way of the boat by its clock (`sailed`), never by asking the browser. On phones the new scene draws every other frame until the boat is gone, and those frames do not count for its resolution.
- On the way to Contact the page's own boat makes the crossing: it slows down and stops at its berth, while the page goes on being drawn (`berth.ts`). No second boat arrives.
- From one blog page to another there is no boat. Only the opened post's cover travels, and only when both pages show it. The next page lies there whole under a picture of the last one, which dissolves in .4 s, while the new words rise. Never fade the grounds or `.content`: the root would show through as a grey block. A group with `animation: none` also stops the browser's own fade of the picture in it, so give that picture its own (`leave`). The cover moves by `translate` and `scale` alone (`glide`), never by its size, and only words inside the window rise: anything else ties the movement to the work of the page, which shows as tiny freezes. A closed menu button keeps still. The frame of the cover cuts the round corners (`::view-transition-group(.cover)`), because Safari leaves them out of the picture. A glow never lies on the cover itself, or it travels along as a square edge. The pictures of the next page are loaded and put in before it appears (`hang()`); a fresh `<img>` is still empty at that moment, even from the cache. Once it is over the painted scenes start one after another (`turn()`). Painted scenes start once that is over.
- Under reduced motion, and in browsers without view transitions, pages change at once.
- A page's script runs once per visit, so it goes through `onPage('.selector', (found, signal) => …)`. Listeners on `window`, `document` and `<html>` take the `signal`. Scenes stop with `onLeave`, `watch` and `release` (`lifetime.ts`).
- An address inside a page, such as an open project, goes through `enter()` and `onPlace()` (`places.ts`), never through `history` itself.

## Loading page

- `src/components/Opening.astro` and `src/opening/` are a layer over the page, in `Layout.astro`. Every page has it except the posts (`opening={false}`). It plays on a first visit or a reload, never on back, forward, a link inside the site or under reduced motion.
- It paints the scene of the page it lies on, as watercolour on wet paper. A scene never knows how: it calls `opening.show()` with what it has drawn, `opening.arrive()` when a file is there, and moves at `opening.pace`. The page's own entrance starts when the layer has dissolved.
- A page gives its waterline as `--shore`.
- The painting is the progress bar: sky, lake, clouds, then the owl where there is one. Up to 62% it follows what this page needs; from there it follows the menu, the crossing and the other pages, which download behind it. It takes at least 4 seconds, plus 1.7 to dissolve. After 6.5 seconds it stops waiting for the other pages, never for its own. Scrolling, clicking or typing hurries it.
- The count is dark ink (`--sky-ink`) on every page: white did not show on the pink skies. A soft light behind it (`--haze`) keeps 3:1 over the dark horizon. The boat brings the lake with it. The owl is awake from the start: closed eyes and blinking were rejected. The count sinks into the lake.
- The words are in `show.ts`: short, dry, one per stage. The bagel break only shows when loading stalls.
- No stroke outlines, no crack lines between the blooms, no wave of light.

## What loads when

- With the HTML: fonts, and the lake on pages that open on it (`LakePreload.astro`).
- After the first paint: the maps and the sky of the first scene (`Preload.astro`, `SkyPreload.astro`) at low priority. `src/scene/skies.ts` holds the choice of sky for both the scene and the preload.
- Once the page's own scene is drawn (`settled.ts`), behind the loading page when there is one: the menu's lake, then the scenes of contact, blog, projects and path (`ahead.ts`). Give such a download to `opening.progress.count()`, so that the percentage includes it. Pointing at a link gets its page first. Nothing is fetched ahead with data saver or on 2G.
- A picture that is in the page is read from its `<img>`, never fetched again.
- A scene is never the only thing on the page. Something painted lies under every canvas, so a page without graphics or connection is a still painting and never black: the page's own picture, and under it a tiny copy that travels inside the HTML (`--sketch`). For the projects page that picture is `src/assets/projects/garden.webp`, a capture of the scene without its projects: capture it again when the scene changes.
- The menu is one element for the whole visit: the router carries it from page to page (`transition:persist`), with its lake. Its pictures are downloaded once the first page is drawn.
- Scenes get their paintings with `download`, which tries three times and keeps each file in memory for the visit, so no painting is asked for twice. What a scene works out from its shapes and paintings (flowers, mountain, paper, brush lines) is kept too, with `once`. When the browser takes the graphics away, the menu and the projects start their scenes again once it gives them back.

## The bagel

Pressing the sun on the home page, or typing "bagel" there, makes the sun set and a bagel rise in its place. Doing it again brings the sun back (`src/scene/bagel.ts`, `toasted` in `water.frag`). It is a secret: no hint, no pointer cursor.

## The scene as a story

- `/` runs as one pinned scene (`src/components/Story.astro`, `src/scene/story.ts`). A section is defined by its sky, not by a panel: `src/scene/views.ts` holds the light, the view and the paper size of every chapter.
- No night skies. Text sits on a bright, misty sky (`mist`) in `--sky-ink`.
- `/` opens on the whole lake. Scrolling closes the scene into a rounded frame that stays on the right, and one narrow column of small text scrolls beside it: introduction, education, work, achievements, projects and tools. A work row has the place, title, city and dates of the résumé. Every other row has one name and one line, with dates on the right, and each section ends with a "Learn more about" link (`home/More.astro`): it is the shared `Link` with an arrow. Rows fade back like every other list. Every row looks the same: no featured row, no paragraphs.
- The page behind the column is a pale sky with brush strokes (`src/assets/strokes.webp`, baked by `studio/strokes/bake.mjs`), blended over `--sky-high` and `--sky-near`. It runs into the lake of the footer.
- Pointing at a row, or focusing it, shows its object or its screenshot in the frame. Scrolling never does: a picture that followed the reader was rejected.
- The text comes up the first time it is reached, never again on the way back (`src/scene/surfacing.ts`). Titles waver like letters under water and calm down, the portrait soaks in like ink. Nothing is hidden without WebGL or under reduced motion. The rows are in `src/cv.ts` and `src/content/projects/`.
- On a phone the picture scrolls away and the column follows it.
- The portrait is the bare cut-out, small, with no paper behind it.

## Footer

- `src/components/Footer.astro` is on every page except `/projects/` (`footer={false}` on `Layout`): a large link to the contact page, the address, and three lists from `src/links.ts`.
- `shore` on `Layout` lays the page on the pale brushed sky (`src/styles/morning.css`) and opens the footer with the painted lake. The landing and the posts use it; behind a post the sky is one flat, lighter colour with faint strokes only by the wave, and the text has a .35px stroke because Luzir Studio is thin. Text there keeps a contrast of 7:1 (WCAG AAA). A post opens on the painted lake (`Lake.astro`) and meets the sky in a wave. The blog list stays on the dark lake and takes only the footer, with `footer="lake"`: there the sky comes out of the dark through indigo. `overScene` keeps one line over a scene that fills the screen, as on the contact page.

## Languages

- `/`, `/journey/`, `/projects/`, `/contact/` and `/blog/` each have a French address under `/fr/` (`/fr/`, `/fr/journey/`, …), built from the same template: one `src/pages/[...lang]/<name>.astro` per page, `getStaticPaths` returning the English and French params. `src/i18n.ts` is the one place that knows how the two addresses relate (`addr`, `canon`, `langOf`, `otherAddress`): everything else reads and writes addresses through it instead of guessing a `/fr` prefix itself.
- Copy lives beside its English text: a `Text` (`{ en, fr }`) field next to each English one in `src/cv.ts` and `src/links.ts`, and an `xFr` field in the `path` and `projects` content schemas (`src/content.config.ts`). The schemas make the French field required, so a new entry without it fails the build instead of shipping half-translated.
- The two blog posts stay English-only at `/blog/<slug>/`; there is no French article. The French blog hub (`/fr/blog/`) lists them with French surrounding text but keeps each title and summary in English, marked `lang="en"`. The old `/fr/blog/itsbagelbot/` and `/fr/blog/soen357miniproject/` addresses redirect to the English articles (`redirects` in `astro.config.mjs`).
- The quiet "Français" / "English" link sits below the five page links in the menu and beside "Back to top" in the footer, computed by `otherAddress()` so it special-cases an article back to `/fr/blog/`. The persisted menu (`transition:persist="menu"`) is relabelled in place on every `astro:after-swap`, in `src/layouts/menu.ts`; nothing duplicates it per language.
- Dates and lists use `Intl` with `fr-CA` (`src/dates.ts`, `listed()` in `Landing.astro`). The core font subset covers U+A0–FF but not œ/Œ, so French copy avoids œ by rewording rather than widening the subset.
- The sitemap is made from the built pages by `@astrojs/sitemap`, so a new page or article needs nothing added.
- `/fr/404.html` is a real file (not just a directory route): Astro renders `/fr/404/` normally and a build integration in `astro.config.mjs` copies it to the literal path static hosts expect.

## Going live

- The site is the Cloudflare Pages project `portfolio`, built from `main` of `AdamOusmer/Portfolio`. A push to `main` is live at once; a push to another branch gets an address of its own to look at first.
- Build command `bun run build`, output `dist`. `.node-version` is there for builds that go through Node.
- `public/_headers` holds the security policy and caching. A new outside script, picture, font or address to fetch from has to be allowed there, and `astro preview` ignores that file: try it with `wrangler pages dev dist`.
- `connect-src` allows `data:` because the build puts very small pictures inside the scripts, which then fetch them.
- The icon is the site's own paper boat with nothing behind it. `bun studio/icon/paint.ts` makes every size; the smallest are a little bluer, to show on a white tab. Only the iPhone icon has a plain blue background, because iPhones paint a clear one black.
- When the site is updated while someone is on it, their next page loads in full (`src/crossing/build.ts`). Without that the menu is set up twice, and one click opens it and hides its links.
- Old addresses are in `astro.config.mjs`, which also writes them to `_redirects`.
- Cloudflare hides email addresses from robots and brings them back with a script that the router would run only once. `src/crossing/edge.ts` lets Cloudflare's scripts, its robot check included, run again on every page. Cloudflare only hides an address in a `mailto:` link or in plain text: never put it in another attribute or in a script. A script of ours must not look for `mailto:` links while a page loads: they may still be hidden.
