// =============================================================
// gametest.ts  -  Tests the GAMEPLAY of version 2 (hand + tools
// + checklist board). Runs after selftest.ts when you choose
// SELF TEST on the title screen.
// =============================================================

namespace InspGameTest {
    let results: string[]
    let passed: number
    let failed: number

    function check(name: string, ok: boolean): void {
        if (ok) passed++
        else failed++
        results.push((ok ? "PASS " : "FAIL ") + name)
    }

    function fits(lines: string[], maxChars: number, maxLines: number): boolean {
        if (lines.length > maxLines) return false
        for (let i = 0; i < lines.length; i++) if (lines[i].length > maxChars) return false
        return true
    }

    // fill the checklist with the right answers for this robot
    function markTruth(): void {
        const b = inspBrokenFlags(InspGame.currentRobot())
        for (let i = 0; i < b.length; i++) InspGame.setMark(i, b[i] ? InspMark.Fail : InspMark.Ok)
    }

    function hasPart(r: InspRobot, p: number): boolean {
        const boxes = InspVenue.robotParts(r, 80, 88)
        for (let i = 0; i < boxes.length; i++) if (boxes[i].part == p) return true
        return false
    }

    export function run(): string[] {
        results = []
        passed = 0
        failed = 0
        InspVenue.setMuted(true)

        // 1. Starting
        InspGame.startEvent(4242)
        check("Event starts on INSPECT", InspGame.screenName() == "INSPECT")
        check("Hand starts empty", InspGame.heldTool() == -1)

        // 2. Using an empty hand
        InspGame.aimAt(InspPart.Drive)
        InspGame.useAtCursor()
        check("Empty hand: pick a tool", InspGame.panelText()[0] == "NO TOOL IN HAND")

        // 3. Picking a tool from the toolbar with A
        InspGame.aimAtSlot(InspTool.Plates)
        InspGame.onA()
        check("Toolbar picks a tool", InspGame.heldTool() == InspTool.Plates)

        // 4. Wrong spot gives no clue
        InspGame.aimAt(InspPart.Drive)
        InspGame.useAtCursor()
        check("Wrong spot: no clue", InspGame.cluesFound() == 0
            && InspGame.panelText()[1] == "Wrong spot for this tool")

        // 5. Right spot gives a reading and a clue
        InspGame.aimAt(InspPart.Plate)
        InspGame.useAtCursor()
        check("Plate check on plate", InspGame.cluesFound() == 1
            && InspGame.panelText()[1].indexOf("Plates:") == 0)

        // 6. Same reading twice counts once
        InspGame.useAtCursor()
        check("Clue counted once", InspGame.cluesFound() == 1)

        // 7. Motor scanner: drivetrain and lift are different
        InspGame.pickTool(InspTool.Motors)
        InspGame.aimAt(InspPart.Drive)
        InspGame.useAtCursor()
        const onDrive = InspGame.panelText()[1]
        InspGame.aimAt(InspPart.Lift)
        InspGame.useAtCursor()
        const onLift = InspGame.panelText()[1]
        check("Motors: drive vs lift", onDrive == "Drivetrain motors:" && onLift == "Lift & intake motors:"
            && InspGame.cluesFound() == 3)

        // 8. Sizing box shows the 18in box
        InspGame.pickTool(InspTool.Size)
        InspGame.aimAt(InspPart.Lift)
        InspGame.useAtCursor()
        check("Sizing box shows box", InspGame.sizingBoxShown())

        // 9. Aiming at empty air
        InspGame.moveCursor(20, 40)
        InspGame.useAtCursor()
        check("Empty air: no reading", InspGame.panelText()[1] == "Nothing here.")

        // 10. The hand cannot leave the screen
        InspGame.moveCursor(-50, 500)
        check("Hand stays on screen", InspGame.cursorX() == 0 && InspGame.cursorY() == 111)

        // 11. Checklist board
        InspGame.onB()
        check("B opens checklist", InspGame.screenName() == "BOARD")
        check("Blank board refused", !InspGame.submitBoard() && InspGame.screenName() == "BOARD"
            && InspGame.boardMessage().length > 0)
        InspGame.onA()
        const m1 = InspGame.markOf(0)
        InspGame.onA()
        const m2 = InspGame.markOf(0)
        InspGame.onA()
        const m3 = InspGame.markOf(0)
        check("A: OK, FAIL, blank", m1 == InspMark.Ok && m2 == InspMark.Fail && m3 == InspMark.Blank)
        InspGame.onLeft()
        const m4 = InspGame.markOf(0)
        InspGame.onRight()
        check("Left=OK Right=FAIL", m4 == InspMark.Ok && InspGame.markOf(0) == InspMark.Fail)
        InspGame.onB()
        check("B goes back to robot", InspGame.screenName() == "INSPECT" && InspGame.markOf(0) == InspMark.Fail)

        // 12. A perfect board
        markTruth()
        const before = InspGame.getScore()
        const ok = InspGame.submitBoard()
        check("Perfect board scores", ok && InspGame.screenName() == "RESULT"
            && InspGame.getPerfect() == 1 && InspGame.getScore() >= before + 105)
        InspGame.onA()
        check("Next robot starts fresh", InspGame.robotNumber() == 1 && InspGame.screenName() == "INSPECT"
            && InspGame.cluesFound() == 0 && InspGame.heldTool() == -1 && InspGame.markOf(0) == InspMark.Blank)

        // 13. An "everything OK" board is graded correctly
        const legal = inspCheck(InspGame.currentRobot()).length == 0
        for (let i = 0; i < inspRuleCount(); i++) InspGame.setMark(i, InspMark.Ok)
        const p0 = InspGame.getPerfect()
        InspGame.submitBoard()
        check("All-OK board graded", legal ? InspGame.getPerfect() == p0 + 1 : InspGame.getPerfect() == p0)
        InspGame.onA()

        // 14. Play to the end
        let guard = 0
        while (InspGame.screenName() == "INSPECT" && guard < 20) {
            markTruth()
            InspGame.submitBoard()
            InspGame.onA()
            guard++
        }
        check("Event reaches END", InspGame.screenName() == "END")

        // 15. Every part can be aimed at, every reading fits,
        //     every needed clue can be found
        let aimOk = true
        let fitOk = true
        let clueOk = true
        for (let seed = 1; seed <= 30; seed++) {
            const ev = inspMakeEvent(seed * 11, 8)
            for (let i = 0; i < ev.length; i++) {
                const r = ev[i]
                for (let p = 0; p < inspPartCount(); p++) {
                    if (hasPart(r, p) && InspVenue.spotFor(r, 80, 88, p).length == 0) aimOk = false
                }
                for (let t = 0; t < inspMeasureToolCount(); t++) {
                    for (let p = -1; p < inspPartCount(); p++) {
                        if (!fits(inspToolUse(t, p, r), 25, 4)) fitOk = false
                    }
                }
                const need = inspCluesNeeded(r)
                for (let k = 0; k < need.length; k++) {
                    let found = false
                    for (let t = 0; t < inspMeasureToolCount(); t++) {
                        for (let p = 0; p < inspPartCount(); p++) {
                            if (hasPart(r, p) && inspClueKey(t, p) == need[k]) found = true
                        }
                    }
                    if (!found) clueOk = false
                }
            }
        }
        check("Every part can be aimed", aimOk)
        check("Readings fit the panel", fitOk)
        check("Every clue can be found", clueOk)
        check("Help text fits page", fits(InspGame.helpLines(), 24, 10))

        InspVenue.setMuted(false)
        InspGame.goToTitle()

        const out: string[] = []
        if (failed == 0) out.push("ALL " + passed + " GAME TESTS PASSED")
        else out.push(failed + " GAME TESTS FAILED, " + passed + " ok")
        for (let i = 0; i < results.length; i++) out.push(results[i])
        for (let i = 0; i < out.length; i++) console.log(out[i])
        return out
    }
}