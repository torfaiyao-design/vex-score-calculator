// =============================================================
// game.ts  -  Screens, controls and scoring for Robot Inspector
//   TITLE -> INSPECT <-> (tool readings, GUIDE, VERDICT)
//         -> RESULT -> next robot ... -> END
// =============================================================

namespace InspGame {
    const S_TITLE = 0
    const S_INSPECT = 1
    const S_VERDICT = 2
    const S_RESULT = 3
    const S_END = 4
    const S_GUIDE = 5
    const S_TEST = 6

    const ROBOTS_PER_EVENT = 8
    const WHITE = 1
    const RED = 2
    const YELLOW = 5
    const GREEN = 7
    const LIGHT_BLUE = 9
    const GREY = 11
    const DARK = 12
    const TAN = 13
    const BROWN = 14
    const BLACK = 15

    // No initializers here on purpose: init() sets everything,
    // so the file order inside MakeCode never matters.
    let screenId: number
    let robots: InspRobot[]
    let idx: number
    let toolSel: number
    let panel: string[]
    let used: boolean[]
    let vSel: number
    let vTop: number
    let score: number
    let correct: number
    let partial: number
    let robotStart: number
    let resultLines: string[]
    let resultColor: number
    let guidePage: number
    let guideBack: number
    let titleSel: number
    let testLines: string[]
    let testTop: number

    export function init(): void {
        screenId = S_TITLE
        robots = []
        idx = 0
        toolSel = 0
        panel = []
        used = []
        vSel = 0
        vTop = 0
        score = 0
        correct = 0
        partial = 0
        robotStart = 0
        resultLines = []
        resultColor = WHITE
        guidePage = 0
        guideBack = S_TITLE
        titleSel = 0
        testLines = []
        testTop = 0
        scene.setBackgroundColor(BLACK)
        scene.createRenderable(100, (target: Image, camera: scene.Camera) => {
            draw(target)
        })
    }

    // ---------- read-only info (used by tests) ----------
    export function screen(): number { return screenId }
    export function screenName(): string {
        const names = ["TITLE", "INSPECT", "VERDICT", "RESULT", "END", "GUIDE", "TEST"]
        return names[screenId]
    }
    export function panelText(): string[] { return panel }
    export function guidePageNumber(): number { return guidePage }
    export function toolsUsed(): number {
        let n = 0
        for (let i = 0; i < used.length; i++) if (used[i]) n++
        return n
    }
    export function goToTitle(): void { screenId = S_TITLE }
    export function currentRobot(): InspRobot { return robots[idx] }
    export function getScore(): number { return score }
    export function getCorrect(): number { return correct }
    export function robotNumber(): number { return idx }

    // ---------- flow ----------
    export function startEvent(seed: number): void {
        robots = inspMakeEvent(seed, ROBOTS_PER_EVENT)
        idx = 0
        score = 0
        correct = 0
        partial = 0
        beginRobot()
    }

    function beginRobot(): void {
        toolSel = 0
        panel = []
        used = []
        for (let i = 0; i < inspMeasureToolCount(); i++) used.push(false)
        robotStart = game.runtime()
        screenId = S_INSPECT
    }

    function usedAllTools(): boolean {
        for (let i = 0; i < used.length; i++) if (!used[i]) return false
        return true
    }

    function openGuide(back: number): void {
        guideBack = back
        screenId = S_GUIDE
    }

    function useTool(): void {
        if (toolSel == InspTool.Guide) {
            openGuide(S_INSPECT)
        } else if (toolSel == InspTool.Verdict) {
            vSel = 0
            vTop = 0
            screenId = S_VERDICT
        } else {
            panel = inspToolRead(toolSel, robots[idx])
            used[toolSel] = true
            InspVenue.beep(0)
        }
    }

    // choice: -1 = PASS, otherwise the rule the player says is broken
    export function submitVerdict(choice: number): void {
        const r = robots[idx]
        const g = inspGrade(r, choice)
        const f = inspCheck(r)
        const secs = Math.idiv(game.runtime() - robotStart, 1000)
        let pts = 0
        resultLines = []
        if (g == InspGrade.Correct) {
            pts = 100 + Math.max(0, 30 - secs)
            correct++
            resultColor = GREEN
            resultLines.push("CORRECT!  +" + pts)
        } else if (g == InspGrade.Partial) {
            pts = 40
            partial++
            resultColor = YELLOW
            resultLines.push("RIGHT TO FAIL  +40")
            resultLines.push("...but wrong rule")
        } else {
            resultColor = RED
            resultLines.push("WRONG VERDICT  +0")
        }
        if (f.length == 0) {
            resultLines.push("Team " + r.team + " was LEGAL.")
        } else {
            resultLines.push("Broke " + inspRuleName(f[0].rule))
            resultLines.push(f[0].detail)
        }
        if (!usedAllTools()) resultLines.push("Tip: use all 6 tools!")
        resultLines.push("Time: " + secs + " s")
        score += pts
        screenId = S_RESULT
        InspVenue.beep(g == InspGrade.Correct ? 1 : 2)
    }

    function nextRobot(): void {
        idx++
        if (idx >= robots.length) {
            idx = robots.length - 1
            screenId = S_END
        } else {
            beginRobot()
        }
    }

    function rating(): string {
        if (correct == ROBOTS_PER_EVENT) return "HEAD INSPECTOR"
        if (correct >= 6) return "CERTIFIED INSPECTOR"
        if (correct >= 4) return "INSPECTOR IN TRAINING"
        return "STUDY THE GUIDE BOOK"
    }

    function titleItems(): string[] {
        return ["START EVENT", "GUIDE BOOK", "SELF TEST"]
    }

    // ---------- controls ----------
    export function onUp(): void { vertical(-1) }
    export function onDown(): void { vertical(1) }
    export function onLeft(): void { horizontal(-1) }
    export function onRight(): void { horizontal(1) }

    function vertical(d: number): void {
        if (screenId == S_TITLE) titleSel = clamp(titleSel + d, 0, titleItems().length - 1)
        else if (screenId == S_VERDICT) {
            vSel = clamp(vSel + d, 0, inspRuleCount())
            if (vSel < vTop) vTop = vSel
            if (vSel > vTop + 8) vTop = vSel - 8
        } else if (screenId == S_TEST) testTop = clamp(testTop + d, 0, Math.max(0, testLines.length - 10))
    }

    function horizontal(d: number): void {
        if (screenId == S_INSPECT) toolSel = clamp(toolSel + d, 0, inspToolCount() - 1)
        else if (screenId == S_GUIDE) guidePage = clamp(guidePage + d, 0, InspGuide.pageCount() - 1)
    }

    export function onA(): void {
        if (screenId == S_TITLE) {
            if (titleSel == 0) startEvent(game.runtime() + 7)
            else if (titleSel == 1) openGuide(S_TITLE)
            else {
                testLines = InspSelfTest.run()             // rules & robots
                const play = InspGameTest.run()            // gameplay
                testLines.push("")
                for (let i = 0; i < play.length; i++) testLines.push(play[i])
                testTop = 0
                screenId = S_TEST
            }
        } else if (screenId == S_INSPECT) useTool()
        else if (screenId == S_VERDICT) submitVerdict(vSel - 1)
        else if (screenId == S_RESULT) nextRobot()
        else if (screenId == S_END) screenId = S_TITLE
        else if (screenId == S_GUIDE) guidePage = clamp(guidePage + 1, 0, InspGuide.pageCount() - 1)
    }

    export function onB(): void {
        if (screenId == S_INSPECT) openGuide(S_INSPECT)
        else if (screenId == S_VERDICT) screenId = S_INSPECT
        else if (screenId == S_GUIDE) screenId = guideBack
        else if (screenId == S_TEST) screenId = S_TITLE
    }

    function clamp(v: number, lo: number, hi: number): number {
        if (v < lo) return lo
        if (v > hi) return hi
        return v
    }

    // ---------- drawing ----------
    function textW(t: string): number {
        return t.length * 6
    }

    function center(img: Image, t: string, y: number, c: number): void {
        img.print(t, 80 - Math.idiv(textW(t), 2), y, c, image.font8)
    }

    function box(img: Image, x: number, y: number, w: number, h: number, border: number): void {
        img.fillRect(x, y, w, h, BLACK)
        img.drawRect(x, y, w, h, border)
    }

    function tickerText(): string {
        let t = "  WELCOME TO THE V5RC OVERRIDE EVENT ... "
        if (robots.length > 0) t += "TEAM " + robots[idx].team + " PLEASE REPORT TO INSPECTION ... "
        return t + "QUALIFICATION MATCHES START SOON ... DRIVE TEAMS TO THE QUEUE ... "
    }

    function header(img: Image): void {
        img.fillRect(0, 0, 160, 10, DARK)
        img.print("INSPECT " + (idx + 1) + "/" + ROBOTS_PER_EVENT, 2, 1, WHITE, image.font8)
        const s = "PTS " + score
        img.print(s, 158 - textW(s), 1, YELLOW, image.font8)
    }

    function hint(img: Image, t: string): void {
        img.fillRect(0, 112, 160, 8, DARK)
        img.print(t, 2, 112, WHITE, image.font8)
    }

    function drawStage(img: Image, ms: number): void {
        InspVenue.drawHall(img, ms)
        InspVenue.drawTicker(img, tickerText(), ms)
        InspVenue.drawInspectionArea(img)
        if (robots.length > 0 && screenId != S_TITLE && screenId != S_END) {
            const r = robots[idx]
            if (screenId != S_RESULT) {
                img.print("TEAM", 2, 56, WHITE, image.font8)
                img.print(r.team, 2, 65, WHITE, image.font8)
                img.print(inspColorName(r.alliance), 2, 74, r.alliance == InspColor.Red ? RED : LIGHT_BLUE, image.font8)
            }
            InspVenue.drawQueue(img, robots.length - idx - 1)
            InspVenue.drawRobot(img, r, 76, 88, screenId == S_INSPECT && toolSel == InspTool.Size && panel.length > 0)
        }
    }

    function draw(img: Image): void {
        const ms = game.runtime()
        img.fill(BLACK)
        if (screenId == S_TITLE) drawTitle(img, ms)
        else if (screenId == S_INSPECT) drawInspect(img, ms)
        else if (screenId == S_VERDICT) drawVerdict(img)
        else if (screenId == S_RESULT) drawResult(img, ms)
        else if (screenId == S_END) drawEnd(img, ms)
        else if (screenId == S_GUIDE) drawGuide(img)
        else drawTest(img)
    }

    function drawTitle(img: Image, ms: number): void {
        img.fillRect(0, 0, 160, 10, DARK)
        center(img, "V5RC OVERRIDE 2026-27", 1, WHITE)
        drawStage(img, ms)
        box(img, 20, 58, 120, 50, YELLOW)
        center(img, "ROBOT INSPECTOR", 61, YELLOW)
        const items = titleItems()
        for (let i = 0; i < items.length; i++) {
            const y = 74 + i * 10
            if (i == titleSel) img.fillRect(22, y - 1, 116, 10, DARK)
            center(img, items[i], y, i == titleSel ? WHITE : GREY)
        }
        hint(img, "Up/Down choose   A = go")
    }

    function drawInspect(img: Image, ms: number): void {
        header(img)
        drawStage(img, ms)
        if (panel.length > 0) {
            box(img, 2, 11, 156, 41, YELLOW)
            for (let i = 0; i < panel.length; i++) {
                img.print(panel[i], 4, 13 + i * 9, i == 0 ? YELLOW : WHITE, image.font8)
            }
        }
        // toolbar
        img.fillRect(0, 96, 160, 16, BLACK)
        for (let t = 0; t < inspToolCount(); t++) {
            const x = t * 20
            if (t == toolSel) {
                img.fillRect(x, 96, 20, 16, DARK)
                img.drawRect(x, 96, 20, 16, WHITE)
            }
            InspVenue.drawToolIcon(img, t, x + 2, 98)
            if (t < used.length && used[t]) img.fillRect(x + 16, 97, 3, 3, GREEN)
        }
        hint(img, inspToolHint(toolSel))
    }

    function drawVerdict(img: Image): void {
        header(img)
        box(img, 0, 10, 160, 102, YELLOW)
        center(img, "VERDICT: TEAM " + robots[idx].team, 12, YELLOW)
        for (let i = 0; i < 9; i++) {
            const o = vTop + i
            if (o > inspRuleCount()) break
            const y = 22 + i * 10
            if (o == vSel) img.fillRect(2, y - 1, 156, 10, DARK)
            if (o == 0) img.print("PASS - robot is legal", 4, y, GREEN, image.font8)
            else img.print("FAIL: " + inspRuleName(o - 1), 4, y, o == vSel ? WHITE : RED, image.font8)
        }
        hint(img, "A = choose   B = back")
    }

    function drawResult(img: Image, ms: number): void {
        header(img)
        drawStage(img, ms)
        box(img, 2, 12, 156, 12 + resultLines.length * 9, resultColor)
        for (let i = 0; i < resultLines.length; i++) {
            img.print(resultLines[i], 4, 15 + i * 9, i == 0 ? resultColor : WHITE, image.font8)
        }
        hint(img, "A = next robot")
    }

    function drawEnd(img: Image, ms: number): void {
        header(img)
        drawStage(img, ms)
        box(img, 6, 14, 148, 82, YELLOW)
        center(img, "EVENT COMPLETE", 17, YELLOW)
        center(img, "Correct: " + correct + " / " + ROBOTS_PER_EVENT, 30, WHITE)
        center(img, "Half right: " + partial, 40, GREY)
        center(img, "Score: " + score, 52, WHITE)
        center(img, "RANK", 66, GREY)
        center(img, rating(), 76, correct >= 6 ? GREEN : YELLOW)
        hint(img, "A = back to title")
    }

    function drawGuide(img: Image): void {
        img.fill(BROWN)
        img.fillRect(4, 3, 152, 106, TAN)
        img.drawRect(4, 3, 152, 106, BLACK)
        const lines = InspGuide.page(guidePage)
        img.print(lines[0], 8, 6, BROWN, image.font8)
        img.drawLine(8, 15, 151, 15, BROWN)
        for (let i = 1; i < lines.length; i++) img.print(lines[i], 8, 9 + i * 9, BLACK, image.font8)
        hint(img, "</> page " + (guidePage + 1) + "/" + InspGuide.pageCount() + "  B = close")
    }

    function drawTest(img: Image): void {
        img.fillRect(0, 0, 160, 10, DARK)
        center(img, "SELF TEST", 1, YELLOW)
        for (let i = 0; i < 10; i++) {
            const k = testTop + i
            if (k >= testLines.length) break
            const t = testLines[k]
            let c = WHITE
            if (t.substr(0, 4) == "PASS" || t.substr(0, 3) == "ALL") c = GREEN
            if (t.substr(0, 4) == "FAIL" || t.indexOf("FAILED") >= 0) c = RED
            img.print(t, 2, 12 + i * 10, c, image.font8)
        }
        hint(img, "Up/Down scroll  B = back")
    }
}