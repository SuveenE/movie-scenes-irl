# How we matched the last four references in the first 500

The times here are offsets in linked excerpts. We have no verified feature timings for these four shots. The matches document what the images show. See [copyright and takedowns](../COPYRIGHT.md) for the separate question of rights.

| Guide | Evidence | Scope |
| --- | --- | --- |
| [A Real Pain](https://4filming.com/a-real-pain-filming-locations-2024/) | In the [Warsaw excerpt at 1:00](https://www.youtube.com/watch?v=GmL7FbJ1p1w&t=60s), Benji crouches in the gap between the bronze figures. His red shirt and pose match the location article. | Photograph from the square. Keep off the monument. |
| [Memories of Underdevelopment](https://trailersfromhell.com/cinesavant/memories-of-underdevelopment/) | The Blu-ray review and [Criterion gallery, image 4](https://www.criterion.com/films/29220-memories-of-underdevelopment) show the telescope against the shutter catch and striped building. | We replaced the museum image with the balcony sequence. The location view shows the outside of the [FOCSA Building](https://en.wikipedia.org/wiki/FOCSA_Building#Penthouses). |
| [PK](https://filmoffice.visitbruges.be/en/filmed/productions/pk) | At [1:30 in Chaar Kadam](https://www.youtube.com/watch?v=WKbwopSXLWU&t=90s), Jaggu stands between two fluted posts. Her blue bicycle is to her left. | The Bruges film office crops the sides of the shot. |
| [The Second Jungle Book](https://www.youtube.com/watch?v=pAkPxkTLSTg&t=97s) | At 1:37 in the scene excerpt, Karait looks up between two branches. The chain and reflected light at the fork match the preview supplied by YouTube. | The preview links to the excerpt. It is excluded from the slider and camera. The [reserve](https://srilankafoundation.org/newsfeed/on-the-trail-of-sri-lankas-famous-film-locations/) is a regional reference. We have no exact tree location. |

## How to close a gap

1. Pick one movie. Check an identified release you can access, a film archive or a published sequence of screen captures. Match the action, crop and fixed landmarks. A production photo of the actors in the right place can differ from the shot on screen.
2. [Send a correction](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml) with the source page, the edition and known time, and two visible details that make the match clear. A link and description are enough. Keep private copies and restricted material off GitHub.
3. In a PR, update the matching key in [data-stills.json](../data-stills.json), set `kind` to `frame` once supported and keep the source page visible in the guide. If you pick another shot, review the caption, location, hint and cue together. Follow the [media review process](../CONTRIBUTING.md#adding-a-linked-comparison).
4. Rebuild and check the comparison in a browser. Remove the row and update the README counts when the change lands.

## Choosing the next 500

The first 500 covered 70 of the titles in the [December 17, 2026 chart snapshot](https://movies.rankhistory.fyi/250/history/2026/12/17). The next 500 added 38 distinct matches. The snapshot is a historical third-party record of the IMDb Top 250. We used it to prioritize research. The site has no live ranking feed.

For each candidate we needed a published shot, evidence connecting it to a real location, a separate photograph of the place, and sources for the filmmakers. A film can qualify with an approximate viewpoint if the guide explains the limitation. For example, [Memento](../data/extstreet/memento-2000.json) uses a nearby street photograph, and [Return of the Jedi](../data/moviemaps/star-wars-episode-vi-return-of-the-jedi-1983.json) explains how a forest background was combined with the riders.

To compare an updated shortlist, put one IMDb title ID per line in a local text file you have the right to use. A list of 250 distinct IDs gives a denominator of 250. Keep the file outside version control.

```sh
npm run catalog
node tools/coverage.mjs .cache/shortlist.txt
```

The first line gives the count. The remaining lines list missing IDs. Multiple guides or translated titles for the same film count once. A withheld image or an unconfirmed still does not count as a frame. Check each remaining film against a shot source and inspect the location view before adding it. A city in the story can be thousands of miles from the shooting location.
