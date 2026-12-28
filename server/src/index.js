import { createApp } from './app.js'

const PORT = Number(process.env.PORT || 5000)
const { server, store } = createApp()

await store.init()

server.listen(PORT, () => {
  console.log(
    `SkillSwap API & Socket.IO server listening on http://localhost:${PORT} (storage: ${store.mode})`,
  )
})

const shutdown = async () => {
  server.close()
  await store.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
