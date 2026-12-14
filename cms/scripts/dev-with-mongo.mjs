import { MongoMemoryServer } from 'mongodb-memory-server'
import { spawn } from 'node:child_process'

const mongo = await MongoMemoryServer.create({
  instance: { dbName: 'aheadterra_cms' },
})

const uri = mongo.getUri()
const nextCli = new URL('../node_modules/next/dist/bin/next', import.meta.url)
const child = spawn(process.execPath, [nextCli.pathname.replace(/^\//, ''), 'dev', '-p', '3100'], {
  cwd: new URL('../', import.meta.url),
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: uri,
  },
})

const shutdown = async () => {
  child.kill('SIGTERM')
  await mongo.stop()
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
