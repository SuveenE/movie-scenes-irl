import { useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { github } from '../atlas/discovery'
import './developer.css'

const install = [
  'git clone ' + github + '.git',
  'cd movie-scenes-irl',
  'npm ci',
  'npm run catalog',
  'npm ci --prefix mcp',
  'npm run --silent --prefix mcp config',
].join(' &&\n')

function Commands() {
  const [status, setStatus] = useState<'copy' | 'copied' | 'manual'>('copy')
  async function copy() {
    try {
      await navigator.clipboard.writeText(install)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }
  return <div className="commands">
    <div>
      <span>Terminal</span>
      <button onClick={copy} aria-live="polite">{status === 'copied' ? <><Check /> Copied</> : <><Copy /> Copy commands</>}</button>
    </div>
    <pre tabIndex={0}><code>{install}</code></pre>
    {status === 'manual' && <span role="status">Select and copy the commands above.</span>}
  </div>
}

export function Developer() {
  return <main className="directory developer">
    <h1>Developer</h1>
    <p>Connect your AI assistant to Movie Scenes IRL with the Model Context Protocol (MCP). Search the atlas and get camera directions, access notes and map links.</p>
    <section>
      <h2>Connect a local client</h2>
      <p>Use Node.js 22.18 or later and an MCP client that supports local servers over stdio. Run these commands in a new folder using Bash or Zsh.</p>
      <Commands />
      <p>The last command prints your configuration. Add the <code>movie-scenes-irl</code> entry to your client’s <code>mcpServers</code> settings, then restart the client.</p>
    </section>
    <section>
      <h2>Plan a trip</h2>
      <blockquote>“I’m going on a trip to Chicago. What interesting places can I visit to recreate scenes from movies? Which shots are easiest?”</blockquote>
      <a href="#index?q=Chicago&sort=easiest">See Chicago scenes in Explore <ArrowUpRight /></a>
      <dl>
        <dt><code>search_scenes</code></dt><dd>Filter by title, location, decade, ease, photo angle or IMDb rank.</dd>
        <dt><code>get_scene</code></dt><dd>Pass a scene ID to get the guide, map and credited sources.</dd>
        <dt><code>search_frame_requests</code></dt><dd>Find films that still need a matching shot. Check the linked galleries and trailers for clues.</dd>
      </dl>
      <p>The server reads your local catalog. It has no access to browser saves or camera photos. It returns source links and keeps image files out of tool results.</p>
      <a href={github + '/tree/main/mcp'}>Setup, tool arguments and updates <ArrowUpRight /></a>
    </section>
  </main>
}
