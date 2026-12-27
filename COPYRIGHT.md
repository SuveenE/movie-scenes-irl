# Copyright and takedowns

Movie Scenes IRL is a free, ad-free guide to the craft of filming on location. Where the sources allow, a guide pairs a film image with a view of the real place. The guide explains a specific choice in the composition and suggests how to line up a new photograph. The project sells no images or access to them.

## Ask us to remove or correct something

[Open the copyright and takedown form](https://github.com/SuveenE/movie-scenes-irl/issues/new?template=copyright.yml). The **Report a rights concern** link in a guide includes the film, year and scene ID. You can also use the form for photos, text, datasets and project screenshots.

Include the following information.

- The scene ID, public guide link or file path, and which part concerns you.
- The name or a short description of the work, your relationship to it and the rights or credit involved. Add a public source if available.
- The change you’re requesting, including any other appearances to review.

We can reply to your GitHub account. **Leave out personal details, identity documents, private contracts, signatures and uploads of the disputed work.** GitHub issues and replies are public.

The public form requires a GitHub account. Anyone without an account can copy the notice from the app’s **Copyright & takedowns** page and send it to the person who provided their copy. If GitHub doesn’t offer forms, [open a plain issue](https://github.com/SuveenE/movie-scenes-irl/issues/new) titled `[Rights]` with the same information. This is a project reporting process. It does not appoint a statutory agent or limit any remedies available to you.

## How we respond

1. A maintainer acknowledges the issue promptly, identifies the material and checks for other appearances, including previews and documentation.
2. We can take material down while reviewing a credible concern. We check attribution, licenses, source terms, the context of the use and any evidence supplied. We may ask for a public reference or another way to identify the work.
3. We remove, replace or correct the material as warranted and reply with the outcome. If we keep it, we explain why. Add new facts to the issue to request another review. We review the evidence before restoring a withheld item.
4. We can change copies under our control. Upstream publishers, independent forks, previous downloads and external caches may retain their own copies.

## Which rights apply

- The [MIT license](LICENSE) covers the project’s original application code. Original scene descriptions, analysis and framing advice are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit Movie Scenes IRL contributors, link the license and indicate changes.
- A film, still, location photo, third-party record, font or screenshot component keeps its own terms. The code and text licenses grant no rights to those works. The [credits](ATTRIBUTION.md) identify licensed assets, source restrictions and attribution requirements, including the noncommercial and ShareAlike conditions on Movieloci material.
- A film’s title, year, cinematographer and production companies identify the work and its makers. Credits may be selective and do not establish current ownership. Rights remain with the respective holders. No endorsement is implied.

## Why the images appear

We use at most one film image per guide for criticism, study and comparison. The globe pairs the selected film image with a location photo at up to 360 pixels per film frame. The guide includes the commentary and, where available, a local alignment tool. The guide distinguishes a documented screen capture from a still whose exact appearance in the released film is uncertain. The index and saved lists use location views only. The app renders each film reference at up to 720 pixels wide, offers no film download and exports only the visitor’s photograph. A remote publisher may deliver a larger file to the browser.

Some images carry explicit licenses. For others, our rationale is limited use for commentary and teaching where the applicable law allows it. Whether a particular use qualifies depends on the work, purpose, amount, market effect and jurisdiction. Free access, attribution, a small image and a removal policy do not settle that question. See the [U.S. Copyright Office’s overview of fair use](https://www.copyright.gov/fair-use/more-info.html). Assess each use in its intended jurisdiction before publishing or reusing material.

For a Singapore publication, review the [fair use factors in section 191](https://sso.agc.gov.sg/Act/CA2021?ProvIds=pr191-) and the [acknowledgement requirement for criticism or review in section 192(2)](https://sso.agc.gov.sg/Act/CA2021?ProvIds=pr192-). Check the law where you make the guide available. A permitted use of a film does not resolve the terms for its host or for a separate location photograph.

## Audit a release

Run `npm run rights` for a summary or `npm run --silent rights -- --json` for an inventory with one row per film and location image. The report lists source pages, credits, delivery method and any recorded terms. It omits direct image addresses and hides the sources of withheld images.

- **Terms linked** means the record links to terms or a public domain designation. Check the scope, author, license version, required notices, modifications and restrictions. A site-wide license may cover only some contributions.
- **Commentary use** identifies a remote film reference accompanied by shot analysis and production credits. The [film review](docs/film-rights.md) covers the publishers, cropping decisions and limits of that rationale. This label describes the display purpose. It does not establish fair use or a license.
- **Source only** means the public build retains a credit and publisher link but omits the media URL. For an unverified [location photo](docs/photo-rights.md), the app shows a regional map. A separate film frame can still appear. A shared file stays out of both panels. The BFI link goes to its home page because its terms restrict deep links.
- **Withheld** means the takedown process blocks the reference, including its media citation. It takes priority over publication rules.
- **Missing**, **photo review** and **commentary review** stop the release if a record lacks a reference or one of the expected checks failed.

The audit checks submitted evidence and delivery decisions. It cannot determine ownership or guarantee that a publisher still offers the same terms. Check availability with `npm run check:pairs`. If you host your own copy, provide a reporting channel your audience can reach.

Maintainers can follow the [removal procedure](CONTRIBUTING.md#handle-a-rights-report).
