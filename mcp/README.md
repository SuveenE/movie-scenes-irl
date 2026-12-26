# Connect an AI client to Movie Scenes IRL

Ask your assistant "I’m going on a trip to Chicago. What interesting places can I visit to recreate scenes from movies? Which shots are easiest?" A local [MCP server](https://modelcontextprotocol.io/docs/develop/build-server) searches the same catalog as Explore. It needs no API key, listening port or running website.

## Set up the server

Use Node.js 22.18 or later and an MCP client that can launch a local process over standard input and output (stdio). From the repository root, run these commands.

```sh
npm ci
npm run catalog
npm ci --prefix mcp
npm test --prefix mcp
npm run --silent --prefix mcp config
```

The last command prints a JSON configuration with the full paths to Node and the server. Merge the `movie-scenes-irl` entry into your client's `mcpServers` section. Keep any other servers you use. The output looks like this.

```json
{
  "mcpServers": {
    "movie-scenes-irl": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/movie-scenes-irl/mcp/server.mjs"]
    }
  }
}
```

Restart the client. Confirm that it lists `search_scenes`, `get_scene` and `search_frame_requests`. Run the config command again if you move the repository or change the Node installation.

## Find a scene

Call `search_scenes` with any combination of filters. This example asks for Chicago filming locations, starting with the easiest shots.

```json
{
  "query": "Chicago",
  "sort": "easiest"
}
```

- `query` accepts a film, franchise, place or year. Try `Singapore` or `films shot in Chicago`.
- `imdbTop` accepts 200, 220 or 250. Results include the chart date and source. Rank filters use that snapshot and sort by rank unless you choose an ease order.
- `sort` accepts `easiest` or `hardest` to reorder results while keeping every matching score.
- `scores` measures ease of recreation from 1 to 5. A 5 is easiest.
- `angles` accepts a list of `aligned`, `similar`, `different` and `context`. The last option shows the location only.
- `framesOnly` requires a confirmed film frame when set to `true`.

Each list accepts any of its selected values. Results must match every active filter. A page contains 10 scenes by default. Set `limit` from 1 to 25. To continue, keep the filters and pass the returned `nextOffset` as `offset` until it is `null`. The totals distinguish scenes from films with several locations.

## Open the guide

Pass a result ID to `get_scene`.

```json
{ "id": "the-dark-knight-2008-franklin" }
```

Use `maps` for Google Maps. Append `guide` to your copy of the app's base URL to open the scene. The coordinates identify the location. The exact camera position can vary. Include the framing hint, access cautions and source credits when sharing an itinerary.

## Research a missing frame

Ask “Which films from the IMDb Top 250 still need a comparison? Show me source links for the first five.” Call `search_frame_requests` with the same pagination and chart options as `search_scenes`.

```json
{ "imdbTop": 250, "limit": 5 }
```

Use `query` for a title, IMDb ID, year or candidate location. Use `decades` to narrow the release years. Each `requests` entry links to a gallery or trailer. Some include a possible location and its source. Check the exact frame, place and access before using a lead. Open `suggest` to review the prefilled GitHub form and contribute your sources. The server never submits the form.

## Refresh the data

After catalog changes, run `npm run catalog` from the repository root and restart the MCP process. The server reads a local snapshot at startup. It skips guides with [withheld images](../COPYRIGHT.md) and returns credited pages without sending image files or direct image addresses.

The tools read catalog data only. They do not request external pages or access browser bookmarks, camera captures or user-provided paths. Your MCP client controls which results it shares with its AI provider.
