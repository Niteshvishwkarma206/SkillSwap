import { createApp } from './app.js'

const PORT = Number(process.env.PORT || 5000)
const { server } = createApp()

server.listen(PORT, () => {
  console.log(`SkillSwap API & Socket.IO server listening on http://localhost:${PORT}`)
})
