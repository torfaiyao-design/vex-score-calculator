// =============================================================
// selftest.ts  -  Tests the rules & robots (v2). Choose "SELF TEST" on the
// title screen: it checks that the game works and shows each
// result on screen (also printed to the console).
// =============================================================

namespace InspSelfTest {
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

    export function run(): string[] {
        results = []
        passed = 0
        failed = 0

        // 1. Every legal robot really passes the rules
        let legalOk = true
        for (let seed = 1; seed <= 60; seed++) {
            for (let d = 0; d < inspDesignCount(); d++) {
                const r = inspMakeLegal(new InspRng(seed * 31 + d), d)
                if (inspCheck(r).length != 0) legalOk = false
            }
        }
        check("Legal robots pass", legalOk)

        // 2. Each broken rule is caught, and ONLY that rule
        for (let rule = 0; rule < inspRuleCount(); rule++) {
            let ok = true
            for (let seed = 1; seed <= 30; seed++) {
                const rng = new InspRng(seed * 97 + rule)
                const r = inspMakeLegal(rng, seed % inspDesignCount())
                inspBreak(r, rule, rng)
                const f = inspCheck(r)
                if (f.length != 1 || f[0].rule != rule || f[0].detail.length > 26) ok = false
            }
            check(inspRuleName(rule), ok)
        }

        // 3. Firmware rule edge cases
        check("Firmware 1.1.5 ok", inspFirmwareOk("1.1.5"))
        check("Firmware 1.10.0 ok", inspFirmwareOk("1.10.0"))
        check("Firmware 2.0.0 ok", inspFirmwareOk("2.0.0"))
        check("Firmware 1.1.4 bad", !inspFirmwareOk("1.1.4"))
        check("Firmware beta bad", !inspFirmwareOk("1.2.0b"))

        // 4. Motor limits: exactly 88W total / 55W drive is legal
        const m = new InspRobot()
        inspSetMotors(m, 5, 0, 3, 0)
        check("88W and 55W legal", inspCheck(m).length == 0)
        inspSetMotors(m, 5, 0, 3, 1)
        check("93.5W caught", inspCheck(m).length == 1)

        // 5. Grading
        const legal = inspMakeLegal(new InspRng(5), 0)
        const bad = inspMakeLegal(new InspRng(6), 1)
        inspBreak(bad, InspRule.Firmware, new InspRng(7))
        check("Grade PASS legal", inspGrade(legal, -1) == InspGrade.Correct)
        check("Grade FAIL legal", inspGrade(legal, InspRule.Size) == InspGrade.Wrong)
        check("Grade PASS bad", inspGrade(bad, -1) == InspGrade.Wrong)
        check("Grade right rule", inspGrade(bad, InspRule.Firmware) == InspGrade.Correct)
        check("Grade wrong rule", inspGrade(bad, InspRule.Size) == InspGrade.Partial)

        // 6. Events: 8 robots, 2 legal, no repeated teams
        let eventOk = true
        for (let seed = 1; seed <= 25; seed++) {
            const ev = inspMakeEvent(seed * 13, 8)
            let legalCount = 0
            for (let i = 0; i < ev.length; i++) {
                if (inspCheck(ev[i]).length == 0) legalCount++
                for (let k = 0; k < i; k++) if (ev[k].team == ev[i].team) eventOk = false
            }
            if (ev.length != 8 || legalCount != 2) eventOk = false
        }
        check("Event mix correct", eventOk)

        // 7. Tool readings and guide pages fit on screen
        let toolsOk = true
        for (let seed = 1; seed <= 40; seed++) {
            const rng = new InspRng(seed * 7)
            const r = inspMakeLegal(rng, seed % inspDesignCount())
            inspBreak(r, seed % inspRuleCount(), rng)
            // v2: every tool on every part (and on empty air)
            for (let t = 0; t < inspMeasureToolCount(); t++) {
                for (let p = -1; p < inspPartCount(); p++) {
                    if (!fits(inspToolUse(t, p, r), 25, 4)) toolsOk = false
                }
            }
        }
        check("Tool text fits screen", toolsOk)
        let guideOk = true
        for (let p = 0; p < InspGuide.pageCount(); p++) {
            if (!fits(InspGuide.page(p), 24, 10)) guideOk = false
        }
        check("Guide text fits page", guideOk)

        // 8. v2 checklist board grading
        const okRobot = inspMakeLegal(new InspRng(11), 2)
        const badRobot = inspMakeLegal(new InspRng(12), 0)
        inspBreak(badRobot, InspRule.Plates, new InspRng(13))
        const allOk: number[] = []
        const blank: number[] = []
        for (let i = 0; i < inspRuleCount(); i++) {
            allOk.push(InspMark.Ok)
            blank.push(InspMark.Blank)
        }
        check("Board: all OK, legal", inspBoardMistakes(okRobot, allOk).length == 0)
        const miss = inspBoardMistakes(badRobot, allOk)
        check("Board: missed bad rule", miss.length == 1 && miss[0] == InspRule.Plates)
        const fixed: number[] = []
        for (let i = 0; i < allOk.length; i++) fixed.push(allOk[i])
        fixed[InspRule.Plates] = InspMark.Fail
        check("Board: right FAIL line", inspBoardMistakes(badRobot, fixed).length == 0)
        check("Board: blank is wrong", inspBoardMistakes(okRobot, blank).length == inspRuleCount())

        const out: string[] = []
        if (failed == 0) out.push("ALL " + passed + " TESTS PASSED")
        else out.push(failed + " FAILED, " + passed + " passed")
        for (let i = 0; i < results.length; i++) out.push(results[i])
        for (let i = 0; i < out.length; i++) console.log(out[i])
        return out
    }
}