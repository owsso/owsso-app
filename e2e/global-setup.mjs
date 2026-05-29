import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  openStudioDb,
  runMigrations,
  seedStudioDb,
  seedCompliance,
  seedTodayDemoData,
} from '../scripts/lib/studio-seed.mjs'
import { writeE2eFixtures } from '../scripts/export-e2e-fixtures.mjs'

export default async function globalSetup() {
  const root = mkdtempSync(join(tmpdir(), 'owsso-e2e-'))
  const projectsRoot = join(root, 'projects')
  mkdirSync(projectsRoot, { recursive: true })
  const dbPath = join(root, 'studio.db')

  const db = openStudioDb(dbPath)
  runMigrations(db)
  seedStudioDb(db, { scale: 1, projectsRoot })
  seedCompliance(db)
  seedTodayDemoData(db)

  const playwrightDir = join(process.cwd(), '.playwright')
  const userDataDir = join(playwrightDir, 'user-data')
  rmSync(userDataDir, { recursive: true, force: true })
  mkdirSync(userDataDir, { recursive: true })
  mkdirSync(playwrightDir, { recursive: true })

  writeE2eFixtures(db, {
    projectsRoot,
    dbPath,
    outputPath: join(playwrightDir, 'fixtures.json'),
  })

  db.close()

  writeFileSync(
    join(playwrightDir, 'env.json'),
    JSON.stringify({
      OWSSO_PROJECTS_ROOT: projectsRoot,
      OWSSO_STUDIO_DB_PATH: dbPath,
      OWSSO_E2E_FIXTURES: join(playwrightDir, 'fixtures.json'),
      OWSSO_USER_DATA: userDataDir,
    }),
  )
}
