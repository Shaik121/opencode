import { describe, expect, test, beforeEach } from "bun:test"
import path from "path"
import { Instance } from "../../src/project/instance"
import { Session } from "../../src/session"
import { Log } from "../../src/util/log"

const projectRoot = path.join(__dirname, "../..")
Log.init({ print: false })

describe("Session archive and unarchive", () => {
  let testDir: string

  beforeEach(async () => {
    testDir = path.join(projectRoot, "__archive_test_" + Date.now())
  })

  test("can archive and unarchive a session", async () => {
    await Instance.provide({
      directory: testDir,
      fn: async () => {
        // Create a new session
        const session = await Session.create({ title: "Test Archive Session" })
        
        // Verify session is not archived initially
        expect(session.time?.archived).toBeUndefined()
        
        // Archive the session
        await Session.setArchived({ sessionID: session.id, time: Date.now() })
        
        // Get fresh session from database using list
        const allSessions = [...Session.listGlobal({ archived: true })]
        const archivedSession = allSessions.find(s => s.id === session.id)
        
        expect(archivedSession).toBeDefined()
        expect(archivedSession?.time?.archived).toBeDefined()
        expect(archivedSession!.time!.archived!).toBeGreaterThan(0)
        
        // Verify it's in archived list
        expect(allSessions.some(s => s.id === session.id)).toBe(true)
        
        // Unarchive the session
        await Session.setArchived({ sessionID: session.id, time: null })
        
        // Get fresh session after unarchive
        const unarchivedSessions = [...Session.listGlobal({ archived: true })]
        const unarchivedSession = unarchivedSessions.find(s => s.id === session.id)
        expect(unarchivedSession).toBeUndefined()
        
        // Verify it appears in normal (non-archived) list
        const normalSessions = [...Session.listGlobal({ archived: false })]
        const normalTestSession = normalSessions.find(s => s.id === session.id)
        expect(normalTestSession).toBeDefined()
      },
    })
  })

  test("archived filter returns only archived sessions", async () => {
    await Instance.provide({
      directory: testDir,
      fn: async () => {
        // Create two sessions
        const session1 = await Session.create({ title: "Session One" })
        const session2 = await Session.create({ title: "Session Two" })
        
        // Archive only session1
        await Session.setArchived({ sessionID: session1.id, time: Date.now() })
        
        // Get archived sessions
        const archivedSessions = [...Session.listGlobal({ archived: true })]
        const archivedIds = archivedSessions.map(s => s.id)
        
        expect(archivedIds).toContain(session1.id)
        expect(archivedIds).not.toContain(session2.id)
        
        // Get non-archived sessions
        const activeSessions = [...Session.listGlobal({ archived: false })]
        const activeIds = activeSessions.map(s => s.id)
        
        expect(activeIds).toContain(session2.id)
        expect(activeIds).not.toContain(session1.id)
      },
    })
  })
})