// =============================================================
// gametest.ts  -  GAMEPLAY TESTING SYSTEM
// Plays the game automatically, pressing the same buttons a
// player would, and checks that every screen, tool, menu and
// score works. Runs together with selftest.ts when you choose
// SELF TEST on the title screen. Results show on screen and in
// the console.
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

    function on(name: string): boolean {
        return InspGame.screenName() == name
    }

    // move the toolbar cursor to tool t
    function goTool(t: number): void {
        for (let i = 0; i < inspToolCount(); i++) InspGame.onLeft()
        for (let i = 0; i < t; i++) InspGame.onRight()
    }

    // open VERDICT and pick a choice (-1 = PASS, else a rule)
    function answer(choice: number): void {
        goTool(InspTool.Verdict)
        InspGame.onA()
        for (let i = 0; i < choice + 1; i++) InspGame.onDown()
        InspGame.onA()
    }

    function rightChoice(): number {
        const f = inspCheck(InspGame.currentRobot())
        return f.length == 0 ? -1 : f[0].rule
    }

    export function run(): string[] {
        results = []
        passed = 0
        failed = 0
        InspVenue.setMuted(true)

        // 1. Starting an event
        InspGame.startEvent(1234)
        check("Event starts", on("INSPECT") && InspGame.robotNumber() == 0 && InspGame.getScore() == 0)

        // 2. Every measuring tool shows its reading
        let toolsOk = true
        for (let t = 0; t < inspMeasureToolCount(); t++) {
            goTool(t)
            InspGame.onA()
            const p = InspGame.panelText()
            if (!on("INSPECT") || p.length < 2 || p[0] != inspToolName(t)) toolsOk = false
        }
        check("Tools show readings", toolsOk)
        check("Used tools marked", InspGame.toolsUsed() == inspMeasureToolCount())

        // 3. Guide book: open with B, turn pages, close
        InspGame.onB()
        check("B opens guide", on("GUIDE"))
        for (let i = 0; i < 30; i++) InspGame.onLeft()     // back to page 1
        InspGame.onRight()
        check("Guide turns page", InspGame.guidePageNumber() == 1)
        for (let i = 0; i < 30; i++) InspGame.onRight()
        check("Guide stops at end", InspGame.guidePageNumber() == InspGuide.pageCount() - 1)
        InspGame.onB()
        check("Guide closes", on("INSPECT"))
        goTool(InspTool.Guide)
        InspGame.onA()
        check("Guide tool opens", on("GUIDE"))
        InspGame.onB()

        // 4. Verdict menu: open and cancel
        goTool(InspTool.Verdict)
        InspGame.onA()
        check("Verdict opens", on("VERDICT"))
        InspGame.onB()
        check("Verdict cancels", on("INSPECT"))

        // 5. Right answer
        let expectCorrect = 0
        answer(rightChoice())
        expectCorrect++
        const s1 = InspGame.getScore()
        check("Right answer scores", on("RESULT") && s1 >= 100 && s1 <= 130 && InspGame.getCorrect() == 1)
        InspGame.onA()
        check("Next robot loads", on("INSPECT") && InspGame.robotNumber() == 1 &&
            InspGame.toolsUsed() == 0 && InspGame.panelText().length == 0)

        // 6. Wrong answer gives 0
        const f = inspCheck(InspGame.currentRobot())
        const before = InspGame.getScore()
        answer(f.length == 0 ? InspRule.Size : -1)
        check("Wrong answer +0", InspGame.getScore() == before && InspGame.getCorrect() == expectCorrect)
        InspGame.onA()

        // 7. Play the rest; test a "wrong rule" answer once (+40)
        let partialDone = false
        let partialOk = false
        let guard = 0
        while (on("INSPECT") && guard < 20) {
            guard++
            const fs = inspCheck(InspGame.currentRobot())
            if (!partialDone && fs.length == 1) {
                const b = InspGame.getScore()
                answer((fs[0].rule + 1) % inspRuleCount())
                partialOk = InspGame.getScore() == b + 40
                partialDone = true
            } else {
                answer(rightChoice())
                expectCorrect++
            }
            InspGame.onA()
        }
        check("Wrong rule gives +40", partialDone && partialOk)
        check("Event ends after 8", on("END") && InspGame.getCorrect() == expectCorrect)
        InspGame.onA()
        check("End -> title", on("TITLE"))

        // 8. Menus can't go past their ends
        InspGame.startEvent(99)
        for (let i = 0; i < 20; i++) InspGame.onRight()
        InspGame.onA()
        check("Toolbar stops at end", on("VERDICT"))
        for (let i = 0; i < 40; i++) InspGame.onDown()
        InspGame.onA()
        check("Last verdict works", on("RESULT"))
        InspGame.goToTitle()
        check("Back to title", on("TITLE"))

        InspVenue.setMuted(false)
        const out: string[] = []
        if (failed == 0) out.push("ALL " + passed + " GAMEPLAY PASSED")
        else out.push("GAMEPLAY: " + failed + " FAILED")
        for (let i = 0; i < results.length; i++) out.push(results[i])
        for (let i = 0; i < out.length; i++) console.log(out[i])
        return out
    }
}
