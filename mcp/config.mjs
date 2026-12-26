import { fileURLToPath } from 'node:url'

const command = process.execPath
const args = [fileURLToPath(new URL('./server.mjs', import.meta.url))]
console.log(JSON.stringify({ mcpServers: { 'movie-scenes-irl': { command, args } } }, null, 2))
