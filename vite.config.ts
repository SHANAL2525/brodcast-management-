import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      // Ignore the directories themselves so locked browser cache files are never traversed.
      ignored: /(?:^|[/\\])(?:\.npm-cache|browser-tmp|browser-profiles|playwright-report|test-results|playwright_(?:chromiumdev_profile|artifacts)-[^/\\]+)(?:[/\\]|$)/,
    },
  },
})
