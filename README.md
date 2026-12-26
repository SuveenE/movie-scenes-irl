# Movie Scenes IRL

Spin the globe, find a filming location and line up your own photo with the shot. The atlas covers **100 films in 53 countries and territories**, from the rooftop in *The Hangover Part II* to the tea hills that stood in for Mayapore in *Indiana Jones and the Temple of Doom*.

![A hand-hatched globe centered on Southeast Asia with the Bangkok rooftop guide for The Hangover Part II](docs/screenshots/bangkok.png)

[Run locally](#run-locally) · [Add a scene](#add-a-scene) · [Photo and film credits](ATTRIBUTION.md) · [Suggest a correction](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml)

## Try a shot

1. Drag the globe or use the on-screen arrows. A number groups several scenes. Zoom in, pick a location or press `/` to search the index by place, movie or year.
2. Open **Tears of Steel** and tap either numbered point. Center the first railing post, then check where the next one lands against the right edge. Each point highlights the matching instruction.
3. Choose **Match the shot**. Start with the supplied reference or choose a film frame you have permission to use. Align the camera or select an existing photo. Fade between the two images or compare them side by side.
4. Save the cropped JPEG. The reference and guide marks stay out of the download. The comparison happens on your device. Bookmarks live in your browser.

![The Tears of Steel guide shows two marked railing posts, the movie timestamp and framing instructions](docs/screenshots/amsterdam.png)

*Film frame © Blender Foundation, [mango.blender.org](https://mango.blender.org/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The app overlays the two markers. [Screenshot credits](docs/screenshots/README.md).*

## Explore on a phone

<p>
  <img src="docs/screenshots/singapore.png" width="32%" alt="Globe and Newton Food Centre for Crazy Rich Asians in Singapore">
  <img src="docs/screenshots/sri-lanka.png" width="32%" alt="Four Sri Lankan filming locations in the index">
  <img src="docs/screenshots/paris.png" width="32%" alt="The Amélie café guide in Paris with a source link and time cue">
</p>

| Search | Places to try |
| --- | --- |
| Sri Lanka | Hanthana Tea Estate in *Indiana Jones and the Temple of Doom*, Mount Lavinia Hotel in *The Bridge on the River Kwai*, Maradana station in *Water*, Udawattakele Sanctuary in *The Second Jungle Book* |
| Singapore | Newton Food Centre in *Crazy Rich Asians*, Henderson Waves in *Equals*, Gardens by the Bay in *Hitman: Agent 47*, Singapore Zoo in *Krrish* |
| Bangkok | The Sirocco terrace in *The Hangover Part II*. Follow the comparison link to see the shot. The guide offers file comparison because of venue restrictions. |

## What the catalog contains

Every entry has a location, a source, a description of the moment and a tip on framing it. **Pins are starting points.** Exact camera positions have not been verified in the field. Check access and current photography rules before traveling. Some sets have disappeared.

| Reference | Coverage |
| --- | --- |
| Bundled film frame | *Tears of Steel* has a licensed frame at 00:00:40 with two alignment points. |
| Location photography | 96 credited photos, including three labeled area views. Photos can show a different angle, date or part of the site. |
| Regional map | *Dr. No*, *Oldboy* and *The Godfather Part II* use a map in place of a local image. |
| External film references | 74 links show the location on screen. Some show another moment at the same venue. |
| Timing | 32 guides have a sourced cue or a frame time. Release cuts can differ. |

The first three rows describe the main visual for each guide. Links and timing cues can overlap with them. The caption identifies the type of reference. When an open frame is unavailable, you can bring your own reference into the comparison tool.

## Run locally

Use Node.js 22.18 or newer and npm. The app runs as a responsive Expo web project. It needs no server credentials, API key or database.

```sh
npm ci
npm start
```

Open the web URL printed by Expo. Use localhost or HTTPS for camera access. You can also compare two local files without granting camera permission.

For a production preview, run the following commands.

```sh
npm run check
npm run preview
```

Open [the globe](http://localhost:4173/), [Bangkok](http://localhost:4173/#globe/the-hangover-part-ii), [Sri Lanka](http://localhost:4173/#index?q=Sri+Lanka), [Singapore](http://localhost:4173/#index?q=Singapore) or [the annotated shot](http://localhost:4173/#scene/tears-of-steel). The `dist/` directory is a static web export. Serve it at the root of an HTTPS site. Scene links use URL fragments so they work on a static host.

## Add a scene

**No setup needed.** [Suggest a scene on GitHub](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml) with a film, venue and source. If you know where to stand, describe how two fixed landmarks line up.

For a pull request, choose **Add a scene** in the app footer. Preview the details, download the validated JSON and add the file under `data/community/`. The form never submits your work automatically. Run `npm run check` and follow [the contribution guide](CONTRIBUTING.md) for media, permissions and review.

## How it works

| Component | Responsibility |
| --- | --- |
| [Atlas](src/atlas/) | React, D3 geographic projection and Canvas draw the rotating globe from local Natural Earth coastlines. DOM buttons handle clustered pins. The searchable index exposes the same catalog. |
| [Guide](src/guide/) | Matches film metadata to credits, time cues, directions and optional points on a full frame. |
| [Camera](src/capture/) | Browser camera access, file selection, crop geometry, opacity comparison and clean JPEG export. |
| [Catalog](tools/catalog.mjs) | Validates individual scene files with [Zod](src/catalog/schema.ts), checks frame hashes and joins [photo credits](data-credits/) at build time. |
| [Contributions](src/contribute/) | Uses the same scene schema in the browser to generate a file for review. |

The catalog is assembled at build time. Browsing it makes no calls to image search, map tiles or film databases. Source and map links open third-party pages when selected.

## Verify a change

```sh
npm run check
npx playwright install chromium
npm run e2e
```

The first command builds the catalog, checks TypeScript, runs unit tests and exports the site. Playwright starts an isolated server on port 4174. It opens every mobile guide and globe preview, exercises search and bookmarks, checks contribution downloads and uses a simulated video input for camera tests.

To refresh the five README images, run `npm run preview` after building, then `npm run screenshots` in a second terminal. Update [image credits](docs/screenshots/README.md) if the featured scenes change.

## Credits and licenses

Application code uses the [MIT license](LICENSE). Original catalog text is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ninety records draw on [Wonwoo Yoon’s Metatake location dataset](https://zenodo.org/records/21336968). Film frames, photographs, fonts and map data retain their individual terms. See [credits and reuse](ATTRIBUTION.md) before redistributing assets.
