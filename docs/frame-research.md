# How we matched the last four references in the first 500

The times here are offsets in linked excerpts. We have no verified feature timings for these four shots. The matches document what the images show. See [copyright and takedowns](../COPYRIGHT.md) for the separate question of rights.

| Guide | Evidence | Scope |
| --- | --- | --- |
| [A Real Pain](https://4filming.com/a-real-pain-filming-locations-2024/) | In the [Warsaw excerpt at 1:00](https://www.youtube.com/watch?v=GmL7FbJ1p1w&t=60s), Benji crouches in the gap between the bronze figures. His red shirt and pose match the location article. | Photograph from the square. Keep off the monument. |
| [Memories of Underdevelopment](https://trailersfromhell.com/cinesavant/memories-of-underdevelopment/) | The Blu-ray review and [Criterion gallery, image 4](https://www.criterion.com/films/29220-memories-of-underdevelopment) show the telescope against the shutter catch and striped building. | We replaced the museum image with the balcony sequence. The location view shows the outside of the [FOCSA Building](https://en.wikipedia.org/wiki/FOCSA_Building#Penthouses). |
| [PK](https://filmoffice.visitbruges.be/en/filmed/productions/pk) | At [1:30 in Chaar Kadam](https://www.youtube.com/watch?v=WKbwopSXLWU&t=90s), Jaggu stands between two fluted posts. Her blue bicycle is to her left. | The Bruges film office crops the sides of the shot. |
| [The Second Jungle Book](https://www.youtube.com/watch?v=pAkPxkTLSTg&t=97s) | At 1:37 in the scene excerpt, Karait looks up between two branches. The chain and reflected light at the fork match the preview supplied by YouTube. | The preview links to the excerpt. It is excluded from the camera. The [reserve](https://srilankafoundation.org/newsfeed/on-the-trail-of-sri-lankas-famous-film-locations/) is a regional reference. We have no exact tree location. |

## How to close a gap

1. Pick one movie. Check an identified release you can access, a film archive or a published sequence of screen captures. Match the action, crop and fixed landmarks. A production photo of the actors in the right place can differ from the shot on screen.
2. [Send a correction](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml) with the source page, the edition and known time, and two visible details that make the match clear. A link and description are enough. Keep private copies and restricted material off GitHub.
3. In a PR, update the matching key in [data-stills.json](../data-stills.json), set `kind` to `frame` once supported and keep the source page visible in the guide. If you pick another shot, review the caption, location, hint and cue together. Follow the [media review process](../CONTRIBUTING.md#adding-a-linked-comparison).
4. Rebuild and check the comparison in a browser. Remove the row and update the README counts when the change lands.

## Choosing the next 500

The first 500 covered 70 of the titles in the [December 17, 2026 chart snapshot](https://movies.rankhistory.fyi/250/history/2026/12/17). The next 500 added 38 distinct matches. The snapshot is a historical third-party record of the IMDb Top 250. We used it to prioritize research. The site has no live ranking feed.

For each candidate we needed a published shot, evidence connecting it to a real location, a separate photograph of the place, and sources for the filmmakers. A film can qualify with an approximate viewpoint if the guide explains the limitation. For example, [Memento](../data/extstreet/memento-2000.json) uses a nearby street photograph, and [Return of the Jedi](../data/moviemaps/star-wars-episode-vi-return-of-the-jedi-1983.json) explains how a forest background was combined with the riders.

## Reviewing the remaining 142

We reviewed the other 142 titles in the same December 17 snapshot and added 89 distinct films. The resulting 197 of 250 count uses IMDb IDs. Additional poses for [La La Land](../data/reshoots/la-la-land-cathys-corner.json), [Roman Holiday](../data/reshoots/roman-holiday-mouth-of-truth.json), [Breakfast at Tiffany’s](../data/reshoots/breakfast-at-tiffanys-fifth-avenue.json) and [The Sound of Music](../data/reshoots/the-sound-of-music-mirabell-steps.json) each add a scene to an existing film.

Of the 53 entries left at that point, 29 are animated works or compilations without a confirmed photographed site for a particular frame. The other 24 needed stronger evidence for the release, the venue or the image pair. In *Memories of Murder*, for example, a photo several kilometers down the railway would miss the shape of the tunnel. In *Hotel Rwanda*, a photo of the actual hotel would misidentify the building used during production.

A [follow-up review](../data/chart/) added 15 guides for 12 more chart films. That brought coverage to 209 of 250. For *Memories of Murder*, the curve of the track and the bright arch in the [FilmGrab frame](https://film-grab.com/2025/06/05/memories-of-murder/) match a [Jinju correspondent’s photograph](https://www.welfarehello.com/community/hometownNews/08fb1957-6a56-4b24-8476-b332c00cae20). Use the two images for comparison only. Stay off the railway. [Prisoners](../data/chart/prisoners-2013.json) shows the search boat passing Porterdale Mill. [Hotel Rwanda](../data/chart/hotel-rwanda-2004-springkell.json) identifies the actual production site at Springkell. Its location photo shows the property for context. The site is private.

The guides distinguish between a landmark, a wider district and a former set. [Tokyo Story](../data/on-film/tokyo-story-1953.json) identifies the temple in Onomichi. [The General](../data/on-film/the-general-1926.json) uses a historical marker near a destroyed trestle and a view of the river. [The Wizard of Oz](../data/on-film/the-wizard-of-oz-1939.json) shows the studio entrance and gives a tabletop exercise. A studio pin identifies a production site and grants no access.

For each addition, check the credited page against the released scene, inspect the image and location photo together, verify the source of the location and ensure that the photo carries terms and attribution. A successful image request only verifies delivery.

To compare an updated shortlist, put one IMDb title ID per line in a local text file you have the right to use. A list of 250 distinct IDs gives a denominator of 250. Keep the file outside version control.

```sh
npm run catalog
node tools/coverage.mjs .cache/shortlist.txt
```

The first line gives the count. The remaining lines list missing IDs. Multiple guides or translated titles for the same film count once. A withheld image or an unconfirmed still does not count as a frame. Check each remaining film against a shot source and inspect the location view before adding it. A city in the story can be thousands of miles from the shooting location.

## Working through missing frames

[Explore → Missing frames](http://localhost:4173/#index?missing=1) keeps candidate films separate from the globe. Of the 32 remaining chart titles, 29 animated titles were set aside. The other 3 appear first in the list. The guides cover 176 titles in the Top 200, 192 in the Top 220 and 218 in the Top 250. The chart filter uses the original rankings, so skipping a film never changes another film’s rank.

Seven more films moved from this list into [guides](../data/chart/). *I Swear* shows the investiture at Glasgow City Chambers. The *A Separation* screenplay names the shoemakers’ section of Tehran’s bazaar. Its guide shows the entrance for context. We could not verify the exact workshop.

The [12th Fail guide](../data/chart/12th-fail-2023.json) pairs a frame of Manoj and Shraddha at dusk with the Dilli Haat entrance. Scene 66 in the published screenplay puts the conversation inside the market. The precise aisle is unknown.

For the [2015 Hindi version of Drishyam](../data/chart/drishyam-2015.json), [Gomantak Times](https://www.gomantaktimes.com/my-goa/art-culture/drishyam-2-to-be-shot-in-goa) identifies Divar’s ferry in its caption. The guide uses the Old Goa landing as a starting point. The riverbank photo shows the crossing from outside the boat.

Three titles still need a match. We could not verify the exact lake in *Children of Heaven* or the stretch of beach in *Maharaja*. For *Gangs of Wasseypur*, a published disc review has frames but the venue for an individual shot still needs checking.

### Reaching 2,000 films

Starting with 1,314 films, we matched 97 of the 686 requests and added 589 more films from other searches. We prioritized the chart gaps, used IMDb vote counts to find widely seen films and included regional hits. Each new guide has a distinct IMDb title ID. The atlas now has 2,013 guides for 2,000 films.

Of those 686 additions, 180 show a matching angle and 316 show a similar angle. Another 96 show the same place from a different angle. The remaining 94 offer location context. For example, [The Hunger Games](../data/world/the-hunger-games-2012.json) shows how the falls line up behind Katniss. [Juror #2](../data/world/juror-2-2024.json) uses a park sign to identify Monterey Square, where the crew filmed the coffee cart scene. The [image credits](../ATTRIBUTION.md) and [rights report](../COPYRIGHT.md#audit-a-release) cover these sources separately.

### Checking the film requests

A title and a venue can both be right while the frame shows a different place. For [Death in Venice](../data/world/death-in-venice-1971.json), the hotel was a lead. The domes and the tower on the point in the frame identify the waterfront at Punta della Dogana. The guide points to that view and explains where to look back across the water.

Prioritize comparisons that show the same viewpoint, such as [Jules and Jim](../data/world/jules-and-jim-1962.json). Compare fixed features like the openings in the railings, the line of the horizon and the buildings on either side. If the surviving photo shows the approach or another part of the site, choose **Location only** and explain what the visitor will still have to find. Leave the film in research when the shot or the venue is uncertain. Check each new guide in the built site with `npm run check:pairs -- <scene-id>`. A successful image load only confirms availability.

The [589 film requests](../research/films.json) each have a gallery or comparison link. For 398 films we also have a tentative filming location. The location and gallery are independent leads. Neither proves that a particular shot shows that place. We matched publisher records by title and release year, checked IDs against the atlas and screened for animation using film type and genre metadata. Some links were found through publisher indexes. We have not checked every image on those sites.

1. Match the release and cut. Find a frame with recognizable landmarks and record the source and timing if known.
2. Verify the real filming site independently of the story. Check rooflines, doorways and sightlines against a separately credited location photo.
3. Use **Suggest a frame** to share evidence. Check the prefilled fields, add photo credits and link to the exact shot. Do not upload copyrighted images to the issue.
4. Follow the [guide checklist](../CONTRIBUTING.md) and remove the completed request in the same change. Run `npm run check` and verify both images in the built guide.
