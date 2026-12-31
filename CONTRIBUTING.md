# Contributing a scene

A useful guide helps someone recognize the place and stand somewhere safe. A location suggestion can start with a source link. A finished comparison needs a film image and a separate photograph of the real place.

## Suggest a location without coding

In **Explore → Missing frames**, select a decade or an IMDb cutoff. Open the gallery or trailer for a film you know. Choose **Suggest a frame** to start a GitHub form with the available sources. Verify the candidate place and add links to the exact shot and a matching location photo. Keep your own contact information and anyone’s private address out of the issue.

For a different title, open [a scene suggestion](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml). Include the movie, year, real venue, city and a public source showing that the crew filmed there. Mention any access restrictions. Use your own words and link to any screen comparison.

For a ready-to-review file, select **Add a scene** in the site footer. Enter the details, preview the scene and download the JSON. Paste the JSON into the suggestion or include it in a pull request. The form never submits on its own.

## Add a file in a pull request

1. If you are completing a [frame request](research/films.json), keep its IMDb ID and remove the corresponding row from that file. Save the downloaded file under `data/community/`. You can also copy [an existing scene](data/asia/crazy-rich-asians.json) and edit it. Remove values that do not apply to the new scene.
2. Give the scene a unique lowercase ID and matching filename, such as `film-year-place.json`. Use one file per shot. A second shot in the same movie can have a different ID.
3. Include an `ease` integer from 1 through 5 in the JSON. The form fills it in for you. For existing guides rated in [data-ease.json](data-ease.json), edit their entry there and avoid duplicating the score. Estimate how easily a visitor with a phone can reproduce this shot on location. Use the scale below.
4. Run `npm ci` with Node 22.18 or newer and `npm run check`. Run `npm start` to inspect the local build. Restart after changing the JSON so the catalog regenerates.
5. Open the index and search for the scene. Check its link, coordinates, map position, directions and sources on a narrow screen. Commit the scene, its rating, any approved assets and their credits. The generated index stays out of Git.

## Rate the shot

| Ease | What the visitor needs |
| --- | --- |
| 5 | A phone and a simple pose or view in a public place. |
| 4 | Straightforward framing with a friend or a short wait for a clear view. |
| 3 | A ticket, specific timing, permission, props or several people. |
| 2 | A difficult angle, remote site, limited access or substantial adaptation. |
| 1 | The original on-site setup is unavailable or unsafe. Explain a safe alternative. |

For a documented fan recreation, add a `recreation` object with a short `title` and an HTTPS `source` describing the visitor example. Put the pose and camera steps in `hint` and restrictions in `caution`. Add an optional `rules` link for the venue. To point to a specific pose in an excerpt, supply both `clip` and its `offset` in m:ss. A film timestamp belongs in a separate `cue`. See the [Bangkok example](data/asia/the-hangover-part-ii.json). Link to fan work and leave personal photos out of the repository.

## Camera positions and film walks

1. Open **Community** on a guide. Share a public link to your own recreation with everyone’s permission. For a better camera position, mark the shot as recreated, tap the map or enter decimal coordinates, and describe the landmark and direction. Review the public GitHub draft. Avoid private addresses and personal information.
2. Before accepting a `cameraSpot`, check public evidence for the photographer’s position independently of the venue. Record latitude, longitude, HTTPS source, the date you checked it in `verifiedOn` and a short `note` explaining what the source establishes. Include a heading in degrees clockwise from north only when supported. Leave the field out when uncertain. [The Batman](data/chicago/the-batman-2022-adams-wabash.json) uses a geotagged reference photo. Current access and the film camera’s exact position remain unconfirmed.
3. For role-specific instructions, add an optional `handoff` list of 2–10 short cues with `role` and `instruction`. Start with the photographer’s position and explain the subject’s pose. See [the Joker crossing](data/chicago/the-dark-knight-2008-franklin.json). Other guides use their regular framing steps. Include access restrictions in `caution`.
4. Propose a walk in [walks.ts](src/trips/walks.ts) with a unique URL slug, city, country, area, a local photo’s scene ID for the preview and an ordered list of distinct scene IDs and short stop names. Check proximity, public approaches, accessibility and venue restrictions. Flag unconfirmed details. The preview must show a place on the route and have documented redistribution terms.
5. Run `npm run check`, then `npm run e2e`. Check the share link from another browser and inspect the offline copy with networking disabled. Keep film frames, personal photographs and remote location images out of offline copies and share cards.

## Compare the camera angles

Look at the full film image and location photo together. Check which way the camera faces, how foreground objects overlap the background, and where lines such as steps or rails converge. Prefer a credited view taken from the same side and height. A crop or a mirror image can hide a mismatch.

For an existing pair, update [data-angles.json](data-angles.json) whenever either image changes. For a new pair, set `angle` in the scene file once reviewed. Leave it out until you have compared both images. The angle filters only include reviewed pairs with both images in the catalog.

| Value | What visitors see | When to use it |
| --- | --- | --- |
| `aligned` | Matching angle | The landmarks line up from nearly the same viewpoint. |
| `similar` | Similar angle | The camera faces the same way but distance, height or framing differs. |
| `different` | Different angle | The same subject is visible from another direction. |
| `context` | Location only | The photo identifies the venue or area without showing the subject clearly. |

Add a short `note` to the photo record when an important detail falls outside the picture. Keep the photographer, source and license with the replacement.

## Write the framing steps

Write one sentence per step in `hint`. Keep access restrictions in `caution` so visitors see them before the checklist. For a one-sentence hint, you can add a first step in [data-framing.json](data-framing.json). Use the scene ID as the key and a single instruction of up to 180 characters as the value.

## What to record

| Field | How to check it |
| --- | --- |
| `film`, `year` | Use the release title and year. Include `imdb` when available. |
| `place`, `city`, `country` | Use the real filming site even if the story is set elsewhere. |
| `lat`, `lon` | Decimal degrees, latitude first. Check the point in a map. A landmark pin is an approximate starting point. |
| `scene`, `description` | Give the moment a short name and one or two original sentences. Avoid dialogue, plot summaries and unnecessary spoilers. |
| `analysis` | Required with a film image. Explain how a specific visual choice changes how we read the scene. Describe the effect of a separation, reflection, camera height or line of sight. Keep it distinct from the plot and the practical directions. |
| `credits` | Required with a film image. Supply arrays of names in `cinematography` and `production` and HTTPS records in `sources`. Check the film, year, role and any alternate names. Leave a lead image-free until you can verify the credits. |
| `source` | HTTPS link supporting the film and venue. A press release, film commission, location specialist or documented visit can help. |
| `hint`, `caution` | Optional. Choose visible landmarks or lines and explain how to align them. Mention changes since filming, permission and safe public access. Set `filesOnly` to `true` to disable live capture. |
| `shot`, `reference` | Optional. Use `shot` for a page displaying the on-screen location. Put background reading in `reference`. Use a page URL here. The media manifests below handle images. |
| `cue` | Optional. Record `time` as `HH:MM:SS` or `HH:MM` for minute precision, a `source` link and an optional `note` about the cut or moment. Do not estimate a time. |

Do not publish the coordinates of a private residence, a restricted viewpoint or a dangerous camera position. A vanished set or a composited shot can still be documented if the limitations are explicit. Check current venue rules before visiting. Describe untested framing ideas as suggestions.

## Photos and film frames

Use one film reference for analysis per guide. Prefer an explicitly licensed image and the smallest adequate source. The globe displays the selected reference at up to 360 pixels wide. The guide renders it at up to 720 pixels wide. Keep film images out of the index, saved list, downloads, marketing art and social cards. For documentation use only images with documented permission to redistribute, with their own credits.

**Location photos** belong in `public/places/<id>.webp`. Add a JSON object keyed by the scene ID under `data-credits/`. Copy one entry from [the Asia manifest](data-credits/asia-photos.json). Supply the file name, alt text, photographer, license name, license URL and original file page. Use `area: true` for a nearby view that lacks the landmark. Keep the full aspect ratio. The guide crops the place photo for comparison and links the full view.

**Stacked comparisons** can use a single HTTPS file when one half is a verified frame and the other is a separately credited location photo. Set `screenPosition` to `top` on the upper image and `bottom` on the lower one. Both records need the same `url` and `screenRatio` (twice the file width divided by its height). Verify the two halves have equal heights and that any credit marks remain visible. Cite the publisher’s page for both. Holding either panel withholds the whole file.

**Bundled movie frames** require a documented grant covering redistribution. Keep the frame separate from the location photo. Use [Tears of Steel](data/guides/tears-of-steel.json) as the worked example. Preserve the original composition. Include the source, creator, license, edition, any required notice, optional time and at least two alignment anchors. Each point is a fraction of the full image from the top left. Store the WebP under `public/frames/` and compute its checksum with `shasum -a 256 public/frames/<file>.webp`. Add attribution to [ATTRIBUTION.md](ATTRIBUTION.md).

When rights are uncertain, submit only a link to the scene page. An image visible online, a publicity photo or a screenshot from a paid stream does not establish permission to redistribute it. A personal comparison made in the browser stays local.

## Adding a linked comparison

For a new guide, keep the entire comparison in one JSON file. Add a `still` object for the film and a `placeView` object for the location photo to the JSON from the form. See the [Kamakura guide](data/tokyo-fox/around-the-world-in-80-days-1956.json) for a complete example. Add `license` and `licenseUrl` together when the photographer provides a license.

Earlier guides use [data-stills.json](data-stills.json) and [data-views.json](data-views.json), keyed by scene ID. Edit those entries in place. Define each image in only one place. Each image needs its own HTTPS `url`, public `source` page, `credit` and descriptive `alt` text. Add a `note` when the camera angle, building or set has changed. A location photo must never serve as the movie reference.

For the film, supply `kind` as well.

- Use `frame` for an identifiable on-screen capture backed by a frame archive, shot comparison or time-coded film reference. Link to the page where reviewers can check the match. A time cue may cover a whole sequence. Only add one when you can cite it.
- Use `still` for a published image of the scene when you cannot confirm that exact frame in the film. A studio can photograph the same moment from another angle.
- Skip posters, unrelated backdrops, fan art, trailer thumbnails, composites and generated images. Check the visible landmarks and the staging against the guide.

Check the displayed frame against the title, caption, timing and instructions. For a recreation, match the people and their poses as well as the location. Check left and right from the photographer’s point of view. If a viewpoint or set has disappeared, describe an accessible alternative. If the source shows extra space around the same shot, set `screenRatio` on `still` only after verifying the center crop against the film. The [Bangkok guide](data/asia/the-hangover-part-ii.json) uses `2.4` to match the excerpt. Check the bend in the railing and the space above Alan’s head. If the publisher stacks the frame above a location comparison, set `screenPosition` to `"top"` with the verified `screenRatio`. Check the boundary on the globe and guide, as in [Adams/Wabash](data/chicago/the-batman-2022-adams-wabash.json). Omit both fields to display the whole image.

For a linked excerpt preview, confirm that the picture actually occurs in the scene, cite the timestamp in the excerpt and set `linkedPreview` to `true` on `still`. The source link should open the clip at that moment. Leave `cue` out unless there is a separately documented timing within the movie. Review the provider’s terms before choosing this format.

Use stable URLs from hosts that allow the intended display. Skip links that require sessions, expiring signatures or modified request headers. If the host blocks embedding, keep the page link in `shot` and look for a different permitted source. Do not work around host restrictions.

After `npm run check`, run `npm run preview`. In a second terminal, run `npx playwright install chromium` once and `npm run check:pairs -- --list-stills`. The live check loads both images for each guide and lists references still awaiting frame-level confirmation. It contacts the publishers and checks availability. Review image identity and reuse terms separately.

## Review checklist

- Check that a source supports both the filming location and the named film. A comparison may show another moment at the venue. Explain that difference.
- Check that the pin, photo and caption agree. Verify any time against the cited source.
- Check image credits, permissions, changes and required notices. The validator checks the shape of the record. Reviewers verify the evidence.
- Keep unrelated fixes separate. Include the problem, how the change fixes it and verification in each PR.

Original code is contributed under [MIT](LICENSE). Original catalog prose is contributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Existing work keeps its own license.

## Handle a rights report

1. Follow [the policy](COPYRIGHT.md). Acknowledge the request in GitHub and keep personal information out of comments, filenames and commits. Check the scene ID, all uses of the image or text, other sizes and source pages.
2. To pause a remote image, edit [data-holds.json](data-holds.json). For example, `{"the-hangover-part-ii":["film"]}` withholds the film image. Use `["location"]` for a photo or `["film","location"]` for both. Keep existing holds in place. Rebuild after editing. The build omits the remote file reference across all guides using the same URL, ignoring fragments. It also removes the held film’s `shot` link. Review other links, different URLs for the same work and screenshot copies separately.
3. For a bundled file, remove the binary from `public/` and its `frame` entry or photo manifest record in the same change. A hold alone cannot remove files from a static site. The build rejects a held local reference and uncredited assets. Remove affected text directly and replace any affected documentation screenshots. Keep required notices for remaining material.
4. Run `npm run check` and `npm run e2e`. Check a clean export for the old URL and file. Confirm that the location still opens, the disputed image is absent from previews and comparisons, and a missing view falls back to the map. Rebuild the affected deployment, invalidate old assets and caches under your control and check the published result.
5. Resolve the report with the outcome. A hold changes the export and leaves the original record available for review. For permanent removal delete the source references, including each reused URL in the manifests, and review any copies in past releases or history separately. Recheck all affected guides before lifting a hold.

## Before public release

Run `npm run rights` and inspect the two rows for your guide with `npm run --silent rights -- --json`. A photo without a supported versioned license or public domain designation becomes a map with a publisher link. The raw media URL stays out of the public build. The same rule covers any frame sharing that file. A new film publisher starts as a link. Review the publisher’s terms and the individual use, then record evidence in the pull request before changing [the publication rules](tools/publication.mjs).

If `still.screenPosition` selects part of a file and the guide uses a separate photo, review the entire file. Set `still.otherPanel` to `film` for another shot or `location` for the same credited photo. For a different licensed photo, provide its `source`, `credit`, `license` and `licenseUrl`. See the [comparison audit](docs/film-rights.md#check-what-the-crop-leaves-out). Leave the field unset if you cannot verify the other panel. The guide will link to the publisher.

- Check each film image and each location photo separately, including embedding terms, territory, license obligations and the basis for commentary. Seek legal review for unresolved uses. A free site and a credit line alone do not grant rights.
- Review repository history, screenshots and issue contents for restricted material or private reports. Confirm that a rights holder outside the repository can reach a monitored reporting channel. Update the repository links for forks and test the issue form using an account without collaborator access.
- Keep this project free and ad-free. The MIT code can be reused under its own terms. A different use of the data or images needs its own rights assessment.
