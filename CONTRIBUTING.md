# Contributing a scene

A useful guide helps someone recognize the place and stand somewhere safe. A film still is optional.

## Suggest a location without coding

Open [a scene suggestion](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml). Include the movie, year, real venue, city and a public source showing that the crew filmed there. Mention any access restrictions. Use your own words and link to any screen comparison.

For a ready-to-review file, select **Add a scene** in the site footer. Enter the details, preview the scene and download the JSON. Paste the JSON into the suggestion or include it in a pull request. The form never submits on its own.

## Add a file in a pull request

1. Save the downloaded file under `data/community/`. You can also copy [an existing scene](data/asia/crazy-rich-asians.json) and edit it. Remove values that do not apply to the new scene.
2. Give the scene a unique lowercase ID and matching filename, such as `film-year-place.json`. Use one file per shot. A second shot in the same movie can have a different ID.
3. Run `npm ci` with Node 22.18 or newer and `npm run check`. Run `npm start` to inspect the local build. Restart after changing the JSON so the catalog regenerates.
4. Open the index and search for the scene. Check its link, coordinates, map position, directions and sources on a narrow screen. Only commit the scene, any approved assets and their credits. The generated index stays out of Git.

## What to record

| Field | How to check it |
| --- | --- |
| `film`, `year` | Use the release title and year. Include `imdb` when available. |
| `place`, `city`, `country` | Use the real filming site even if the story is set elsewhere. |
| `lat`, `lon` | Decimal degrees, latitude first. Check the point in a map. A landmark pin is an approximate starting point. |
| `scene`, `description` | Give the moment a short name and one or two original sentences. Avoid dialogue, plot summaries and unnecessary spoilers. |
| `source` | HTTPS link supporting the film and venue. A press release, film commission, location specialist or documented visit can help. |
| `hint`, `caution` | Optional. Choose visible landmarks or lines and explain how to align them. Mention changes since filming, permission and safe public access. Set `filesOnly` to `true` to disable live capture. |
| `shot`, `reference` | Optional. Use `shot` for a page displaying the on-screen location. Put background reading in `reference`. No direct hotlinks to an image. |
| `cue` | Optional. Record `time` as `HH:MM:SS` or `HH:MM` for minute precision, a `source` link and an optional `note` about the cut or moment. Do not estimate a time. |

Do not publish the coordinates of a private residence, a restricted viewpoint or a dangerous camera position. A vanished set or a composited shot can still be documented if the limitations are explicit. Check current venue rules before visiting. Describe untested framing ideas as suggestions.

## Photos and film frames

**Location photos** belong in `public/places/<id>.webp`. Add a JSON object keyed by the scene ID under `data-credits/`. Copy one entry from [the Asia manifest](data-credits/asia-photos.json). Supply the file name, alt text, photographer, license name, license URL and original file page. Use `area: true` for a nearby view that lacks the landmark. Keep the full aspect ratio. The guide displays the whole image, while the atlas crops its preview.

**Movie frames** require a documented grant covering redistribution. Keep the frame separate from the location photo. Use [Tears of Steel](data/guides/tears-of-steel.json) as the worked example. Preserve the original composition. Include the source, creator, license, edition, any required notice, optional time and at least two alignment anchors. Each point is a fraction of the full image from the top left. Store the WebP under `public/frames/` and compute its checksum with `shasum -a 256 public/frames/<file>.webp`. Add attribution to [ATTRIBUTION.md](ATTRIBUTION.md).

When rights are uncertain, submit only a link to the scene page. An image visible online, a publicity photo or a screenshot from a paid stream does not establish permission to redistribute it. A personal comparison made in the browser stays local.

## Review checklist

- Check that a source supports both the filming location and the named film. A comparison may show another moment at the venue. Explain that difference.
- Check that the pin, photo and caption agree. Verify any time against the cited source.
- Check image credits, permissions, changes and required notices. The validator checks the shape of the record. Reviewers verify the evidence.
- Keep unrelated fixes separate. Include the problem, how the change fixes it and verification in each PR.

Original code is contributed under [MIT](LICENSE). Original catalog prose is contributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Existing work keeps its own license.
