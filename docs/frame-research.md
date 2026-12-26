# Film frames still to verify

Each of these guides shows a published image of the scene. The open question is whether the image matches a frame in the released film. This list records the first review. Run `npm run check:pairs -- --list-stills` against the local preview for current coverage.

| Film and reference | Location | What to look for |
| --- | --- | --- |
| [A Real Pain (2024)](<https://4filming.com/a-real-pain-filming-locations-2024/>) | Krasiński Square | Benji imitating the bronze figures in Warsaw. Check the composition against the feature, since the location article also uses promotional imagery. |
| [Crazy Rich Asians (2018)](<https://www.sceen-it.com/sceen/2922/Crazy-Rich-Asians/Newton-Food-Centre>) | Newton Food Centre | Nick and Rachel laughing across the table, with the lit stalls behind them. Check against the feature edit of the supper sequence. |
| [Lawrence of Arabia (1962)](<https://www.sceen-it.com/sceen/929/Lawrence-of-Arabia/Pilate-s-House-Salon-of-the-Frescoes>) | Casa de Pilatos | Lawrence beside the tiles and balcony. Check the specific room, since several buildings in Seville stood in for the club. |
| [Memories of Underdevelopment (1968)](<https://www.festival-cannes.com/en/f/memorias-del-subdesarrollo/>) | Finca Vigía | Sergio looking up at a mounted trophy. The festival gallery image is vertical. Look for the full composition from the museum sequence. |
| [PK (2014)](<https://filmoffice.visitbruges.be/en/filmed/productions/pk>) | Sint-Annareibrug | Jaggu standing beside her bicycle on the bridge. Check the posts against the Bruges film office image. |
| [The Devil Wears Prada (2006)](<https://www.sceen-it.com/sceen/6414/The-Devil-Wears-Prada/Place-de-la-Concorde-Fontaine-des-Fleuves>) | Fontaine des Fleuves | Andy holding her phone beside the fountain before throwing it into the water. |
| [The Godfather (1972)](<https://www.sceen-it.com/sceen/609/The-Godfather/Bar-Vitelli>) | Bar Vitelli | Michael and his companions speaking to the owner on the terrace. Look for the sign and doorway in the background. |
| [The Hangover (2009)](<https://www.sceen-it.com/sceen/1806/The-Hangover/Caesar-s-Palace>) | Caesars Palace | The police car pulls up at the valet stand under the portico. |
| [The Killer (2023)](<https://www.sceen-it.com/sceen/7319/The-Killer/Columbus-Park>) | Parque Colón | The man in the hat walking past the benches in the square. |
| [The Second Jungle Book: Mowgli & Baloo (1997)](<https://moriareviews.com/fantasy/second-jungle-book-mowgli-balaoo-1997.htm>) | Udawattakele Sanctuary | Mowgli on the forest floor beside a monkey wearing a red jacket. Check the clearing separately from the shot. |
| [The Suicide Squad (2021)](<https://www.looper.com/873013/where-is-the-cast-of-the-thundermans-now/>) | Clérigos Tower | Young Cleo and her father sitting together high above Porto at night. |
| [Water (2005)](<https://www.sbs.com.au/whats-on/article/water-review/9zj4e5xlf>) | Bolgoda Lake | Kalyani and Narayan by the lake, with a small domed pavilion behind them. |

## How to close a gap

1. Pick one movie. Check an identified release you can access, a film archive or a published sequence of screen captures. Match the action, crop and fixed landmarks. A production photo of the actors in the right place can differ from the shot on screen.
2. [Send a correction](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=scene.yml) with the source page, the edition and known time, and two visible details that make the match clear. A link and description are enough. Keep private copies and restricted material off GitHub.
3. In a PR, update the matching key in [data-stills.json](../data-stills.json), set `kind` to `frame` once supported and keep the source page visible in the guide. If you pick another shot, review the caption, location, hint and cue together. Follow the [media review process](../CONTRIBUTING.md#adding-a-linked-comparison).
4. Rebuild and check the comparison in a browser. Remove the row and update the README counts when the change lands.
