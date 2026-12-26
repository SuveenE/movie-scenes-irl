# Credits and reuse

The original application code uses the [MIT license](LICENSE). Original catalog descriptions and directions are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited to Movie Scenes IRL contributors. Linked work and third-party assets keep their own terms.

## Film frames

*Tears of Steel* (2012), (CC) Blender Foundation | [mango.blender.org](https://mango.blender.org/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). [Frame 961](https://media.xiph.org/tearsofsteel/tearsofsteel-1080-png/graded_edit_final_00961.png) at 24 fps was transcoded to WebP with the full frame intact. The interface and documentation may show markers or transparency over it. See the [original notice](public/frames/tears-of-steel.txt) for excluded logos and retained portrait and privacy rights.

The bridge is a [location lead](https://www.quollism.com/b/archives/2105). The [coordinates of Brug 73](https://www.wikidata.org/wiki/Q112943522) identify a bridge, not a camera position.

## References served by other sites

[Film images](data-stills.json) and [location views](data-views.json) link to the original publishers. Each record contains the direct URL for display, the source page for context, a credit and a description. A credit that gives the film title and year identifies the work. The source page may list additional rights holders.

Only the licensed *Tears of Steel* frame is included in the repository. The app loads other film images directly from their publishers when viewed. The MIT and catalog licenses do not cover these images. Check the source terms and obtain required permissions before public use, mirroring or redistribution. Report a broken image or a rights concern [with its scene link](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml).

## Typography

Gelasio by the Gelasio Project Authors. The [original SIL Open Font License](public/fonts/OFL.txt) accompanies the variable font.

## World catalog

Entries with a `metatake` field under `data/world` use the [Metatake Film Filming-Locations Dataset (2026)](https://zenodo.org/records/21336968) by Wonwoo Yoon, [Metatake](https://metatake.net), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We selected filming records for venues and landmarks, shortened names, and wrote scene summaries and composition suggestions. The geodata license does not grant rights to stills or film criticism.

The [CSV snapshot](https://huggingface.co/datasets/wonwooyoon/metatake-filming-locations/tree/458c1a8f7cbad636a5402beead79066bb7f09305) has SHA-256 `a477030cbb8f96a8ee78c7f517569c42a411285baa9438b2d96ad613019f56aa`. Use each entry's `metatake` slug to find its original rows. Treat the coordinates as a starting point for research.

## Cartography and type

Coastlines come from [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) via [world-atlas](https://github.com/topojson/world-atlas), converted to GeoJSON. Coastline data is in the public domain.

[DM Sans](public/fonts/dm-sans-OFL.txt) and [Caveat](public/fonts/caveat-OFL.txt) are distributed with their SIL Open Font Licenses.

## Location photography

The location photos are separate from the movie frames. Each entry in the [Amsterdam](data-credits/guides.json), [Asia](data-credits/asia-photos.json), [world A](data-credits/world-a.json), and [world B](data-credits/world-b.json) manifests credits the photographer, links the original file page with its title, and identifies the applicable license or public-domain status. Follow the source link for the original resolution and full attribution. Each photo remains under its individual terms, including the corresponding ShareAlike terms where applicable.

We resized photos and transcoded them to WebP. The atlas and index crop previews to fit. In the guide the location photo fills the same shape as the film image. Open the full-size view to see the uncropped photo. Any documentation screenshots that include a photo use the same attribution by film ID. The three area views cover the Hanthana hills, Bolgoda Lake, and the shops near Modica Market. None establishes an exact camera position.

## External scene references

The `shot` links lead to film and location comparisons on third-party sites. Some show another moment at the same venue. The `cue` fields cite timings from [Movieloci](https://movieloci.com/2860-The-Hangover-Part-II), [Ext.Street](https://www.extstreet.com/) and [Tokyo Fox](https://tokyofox.net/2017/07/17/sri-lanka-2017-pt-vi-the-bridge-on-the-river-kwai-filming-locations/) beside the relevant record. Times can shift with each release. No image from these external comparison pages is bundled.
