# Film frames still to verify

Each of these guides shows a published image of the scene. The open question is whether the image matches a frame in the released film. Run `npm run check:pairs -- --list-stills` against the local preview for current coverage.

| Film and reference | Location | What to look for |
| --- | --- | --- |
| [A Real Pain (2024)](<https://4filming.com/a-real-pain-filming-locations-2024/>) | Krasiński Square | Benji imitating the bronze figures in Warsaw. Check the composition against the feature, since the location article also uses promotional imagery. |
| [Memories of Underdevelopment (1968)](<https://www.festival-cannes.com/en/f/memorias-del-subdesarrollo/>) | Finca Vigía | Sergio looking up at a mounted trophy. The festival gallery image is vertical. Look for the full composition from the museum sequence. |
| [PK (2014)](<https://filmoffice.visitbruges.be/en/filmed/productions/pk>) | Sint-Annareibrug | Jaggu standing beside her bicycle on the bridge. Check the posts against the Bruges film office image. |
| [The Second Jungle Book: Mowgli & Baloo (1997)](<https://moriareviews.com/fantasy/second-jungle-book-mowgli-balaoo-1997.htm>) | Udawattakele Sanctuary | Mowgli on the forest floor beside a monkey wearing a red jacket. Check the clearing separately from the shot. |

## How to close a gap

1. Pick one movie. Check an identified release you can access, a film archive or a published sequence of screen captures. Match the action, crop and fixed landmarks. A production photo of the actors in the right place can differ from the shot on screen.
2. [Send a correction](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml) with the source page, the edition and known time, and two visible details that make the match clear. A link and description are enough. Keep private copies and restricted material off GitHub.
3. In a PR, update the matching key in [data-stills.json](../data-stills.json), set `kind` to `frame` once supported and keep the source page visible in the guide. If you pick another shot, review the caption, location, hint and cue together. Follow the [media review process](../CONTRIBUTING.md#adding-a-linked-comparison).
4. Rebuild and check the comparison in a browser. Remove the row and update the README counts when the change lands.
