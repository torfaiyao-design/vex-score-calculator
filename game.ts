// =============================================================
// game.ts  -  Screens, controls and scoring for Robot Inspector
// VERSION 2:
//   * You move a hand (arrow) with the D-pad, pick a tool from
//     the toolbar, drag it onto a part of the robot and press A.
//   * Instead of PASS/FAIL you fill in a CHECKLIST BOARD:
//     every rule gets OK or FAIL, then you SIGN & SUBMIT.
//
//   TITLE -> INSPECT <-> (CHECKLIST BOARD, GUIDE)
//         -> RESULT -> next robot ... -> END
// =============================================================

namespace InspGame {
    const S_TITLE = 0
    const S_INSPECT = 1
    const S_BOARD = 2
    const S_RESULT = 3
    const S_END = 4
    const S_GUIDE = 5
    const S_TEST = 6
    const S_HELP = 7

    const ROBOTS_PER_EVENT = 8
    const ROBOT_CX = 80        // where the robot stands on the table
    const ROBOT_BASE = 88
    const TOOLBAR_Y = 96
    const BOARD_ROWS = 9       // checklist lines visible at once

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
    let held: number           // tool in your hand, -1 = empty hand
    let curX: number           // where the hand points
    let curY: number
    let holdFrames: number     // how long an arrow has been held
    let panel: string[]
    let showBox: boolean
    let clues: number[]
    let marks: number[]
    let bSel: number
    let bTop: number
    let boardMsg: string
    let boardMsgUntil: number
    let score: number
    let perfect: number
    let rightVerdict: number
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
        held = -1
        curX = ROBOT_CX
        curY = 60
        holdFrames = 0
        panel = []
        showBox = false
        clues = []
        marks = []
        bSel = 0
        bTop = 0
        boardMsg = ""
        boardMsgUntil = 0
        score = 0
        perfect = 0
        rightVerdict = 0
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
        game.onUpdate(() => update())
    }

    // ---------- read-only info (used by tests) ----------
    export function screen(): number { return screenId }
    export function screenName(): string {
        const names = ["TITLE", "INSPECT", "BOARD", "RESULT", "END", "GUIDE", "TEST", "HELP"]
        return names[screenId]
    }
    export function panelText(): string[] { return panel }
    export function guidePageNumber(): number { return guidePage }
    export function goToTitle(): void { screenId = S_TITLE }
    export function currentRobot(): InspRobot { return robots[idx] }
    export function getScore(): number { return score }
    export function getPerfect(): number { return perfect }
    export function getCorrect(): number { return perfect }      // old name
    export function getRightVerdicts(): number { return rightVerdict }
    export function robotNumber(): number { return idx }
    export function heldTool(): number { return held }
    export function cursorX(): number { return Math.floor(curX) }
    export function cursorY(): number { return Math.floor(curY) }
    export function cluesFound(): number { return clues.length }
    export function toolsUsed(): number { return clues.length }  // old name
    export function cluesNeeded(): number { return inspCluesNeeded(robots[idx]).length }
    export function markOf(rule: number): number { return marks[rule] }
    export function boardMessage(): string { return boardMsg }
    export function sizingBoxShown(): boolean { return showBox }

    export function helpLines(): string[] {
        return [
            "HOW TO PLAY",
            "Arrows: move your hand",
            "Hold arrow = go faster",
            "A on toolbar: pick tool",
            "Drag tool onto robot,",
            "press A to inspect it.",
            "Each tool has its spot!",
            "B: open the checklist",
            "Mark every rule OK/FAIL",
            "then SIGN & SUBMIT."
        ]
    }

    // ---------- flow ----------
    export function startEvent(seed: number): void {
        robots = inspMakeEvent(seed, ROBOTS_PER_EVENT)
        idx = 0
        score = 0
        perfect = 0
        rightVerdict = 0
        beginRobot()
    }

    function beginRobot(): void {
        held = -1
        curX = ROBOT_CX
        curY = 60
        panel = []
        showBox = false
        clues = []
        marks = []
        for (let i = 0; i < inspRuleCount(); i++) marks.push(InspMark.Blank)
        bSel = 0
        bTop = 0
        boardMsg = ""
        robotStart = game.runtime()
        screenId = S_INSPECT
    }

    function openGuide(back: number): void {
        guideBack = back
        screenId = S_GUIDE
    }

    export function openBoard(): void {
        boardMsg = ""
        screenId = S_BOARD
    }

    // ---------- the hand ----------
    export function moveCursor(x: number, y: number): void {
        curX = clamp(x, 0, 159)
        curY = clamp(y, 10, 111)
    }

    // toolbar slot under the hand, or -1
    function hoverSlot(): number {
        if (curY < TOOLBAR_Y) return -1
        return clamp(Math.idiv(Math.floor(curX), 20), 0, inspToolCount() - 1)
    }

    // robot part under the hand, or -1
    function hoverPart(): number {
        if (curY >= TOOLBAR_Y || robots.length == 0) return -1
        return InspVenue.partAt(robots[idx], ROBOT_CX, ROBOT_BASE, Math.floor(curX), Math.floor(curY))
    }

    // Move the hand onto a part (for tests). false = robot has no such part
    export function aimAt(part: number): boolean {
        const s = InspVenue.spotFor(robots[idx], ROBOT_CX, ROBOT_BASE, part)
        if (s.length == 0) return false
        moveCursor(s[0], s[1])
        return true
    }

    // Move the hand onto a toolbar slot (for tests)
    export function aimAtSlot(slot: number): void {
        moveCursor(slot * 20 + 10, TOOLBAR_Y + 7)
    }

    export function pickTool(t: number): void {
        if (t == InspTool.Guide) openGuide(S_INSPECT)
        else if (t == InspTool.Verdict) openBoard()
        else {
            held = t
            InspVenue.beep(0)
        }
    }

    // What A does on the inspect screen
    export function useAtCursor(): void {
        const slot = hoverSlot()
        if (slot >= 0) {
            pickTool(slot)
            return
        }
        if (held < 0) {
            panel = ["NO TOOL IN HAND", "Move to the toolbar", "and press A to pick one."]
            InspVenue.beep(3)
            return
        }
        const part = hoverPart()
        const r = robots[idx]
        panel = inspToolUse(held, part, r)
        if (inspToolWorksOn(held, part)) {
            showBox = held == InspTool.Size
            const key = inspClueKey(held, part)
            if (key >= 0 && clues.indexOf(key) < 0) clues.push(key)
            InspVenue.beep(0)
        } else {
            showBox = false
            InspVenue.beep(3)
        }
    }

    // Runs every frame: holding an arrow moves the hand, faster
    // the longer you hold it.
    function update(): void {
        if (screenId != S_INSPECT) {
            holdFrames = 0
            return
        }
        let dx = 0
        let dy = 0
        if (controller.left.isPressed()) dx -= 1
        if (controller.right.isPressed()) dx += 1
        if (controller.up.isPressed()) dy -= 1
        if (controller.down.isPressed()) dy += 1
        if (dx == 0 && dy == 0) {
            holdFrames = 0
            return
        }
        holdFrames++
        let speed = 1
        if (holdFrames > 25) speed = 3
        else if (holdFrames > 8) speed = 2
        moveCursor(curX + dx * speed, curY + dy * speed)
    }

    // ---------- the checklist board ----------
    export function setMark(rule: number, m: number): void {
        if (rule >= 0 && rule < marks.length) marks[rule] = m
    }

    function markedCount(): number {
        let n = 0
        for (let i = 0; i < marks.length; i++) if (marks[i] != InspMark.Blank) n++
        return n
    }

    // false = not every line is marked yet
    export function submitBoard(): boolean {
        if (markedCount() < inspRuleCount()) {
            boardMsg = "Mark every line first!"
            boardMsgUntil = game.runtime() + 2000
            InspVenue.beep(2)
            return false
        }
        gradeBoard()
        return true
    }

    function gradeBoard(): void {
        const r = robots[idx]
        const broken = inspBrokenFlags(r)
        const mistakes = inspBoardMistakes(r, marks)
        const secs = Math.idiv(game.runtime() - robotStart, 1000)
        let reallyBad = false
        let saidFail = false
        for (let i = 0; i < inspRuleCount(); i++) {
            if (broken[i]) reallyBad = true
            if (marks[i] == InspMark.Fail) saidFail = true
        }
        let pts = (inspRuleCount() - mistakes.length) * 5
        resultLines = []
        if (mistakes.length == 0) {
            pts += 50 + Math.max(0, 90 - secs)
            perfect++
            resultColor = GREEN
            resultLines.push("PERFECT CHECKLIST +" + pts)
        } else if (reallyBad == saidFail) {
            rightVerdict++
            resultColor = YELLOW
            resultLines.push("RIGHT VERDICT  +" + pts)
            resultLines.push(mistakes.length + " line(s) wrong")
        } else {
            resultColor = RED
            resultLines.push(reallyBad ? "ILLEGAL ROBOT PASSED" : "LEGAL ROBOT FAILED")
            resultLines.push("+" + pts + " for right lines")
        }
        const f = inspCheck(r)
        if (f.length == 0) {
            resultLines.push("Team " + r.team + " was LEGAL.")
        } else {
            resultLines.push("Broke " + inspRuleName(f[0].rule))
            resultLines.push(f[0].detail)
        }
        for (let i = 0; i < mistakes.length && i < 2; i++) {
            const m = mistakes[i]
            if (broken[m]) resultLines.push("Missed " + inspRuleCode(m) + ": was broken")
            else resultLines.push(inspRuleCode(m) + ": wrongly failed")
        }
        if (mistakes.length > 2) resultLines.push("+" + (mistakes.length - 2) + " more wrong line(s)")
        resultLines.push("Clues " + clues.length + "/" + inspCluesNeeded(r).length + "  Time " + secs + "s")
        score += pts
        screenId = S_RESULT
        InspVenue.beep(mistakes.length == 0 ? 1 : 2)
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
        if (perfect == ROBOTS_PER_EVENT) return "HEAD INSPECTOR"
        if (perfect >= 6) return "CERTIFIED INSPECTOR"
        if (perfect >= 4) return "INSPECTOR IN TRAINING"
        return "STUDY THE GUIDE BOOK"
    }

    function titleItems(): string[] {
        return ["START EVENT", "HOW TO PLAY", "GUIDE BOOK", "SELF TEST"]
    }

    // ---------- controls ----------
    // (On the inspect screen the arrows are read every frame in
    //  update(), so the button events below do nothing there.)
    export function onUp(): void { vertical(-1) }
    export function onDown(): void { vertical(1) }
    export function onLeft(): void { horizontal(-1) }
    export function onRight(): void { horizontal(1) }

    function vertical(d: number): void {
        if (screenId == S_TITLE) titleSel = clamp(titleSel + d, 0, titleItems().length - 1)
        else if (screenId == S_BOARD) {
            bSel = clamp(bSel + d, 0, inspRuleCount())      // last row = SUBMIT
            if (bSel < bTop) bTop = bSel
            if (bSel > bTop + BOARD_ROWS - 1) bTop = bSel - (BOARD_ROWS - 1)
        } else if (screenId == S_TEST) testTop = clamp(testTop + d, 0, Math.max(0, testLines.length - 10))
    }

    function horizontal(d: number): void {
        if (screenId == S_GUIDE) guidePage = clamp(guidePage + d, 0, InspGuide.pageCount() - 1)
        else if (screenId == S_BOARD && bSel < inspRuleCount()) {
            setMark(bSel, d < 0 ? InspMark.Ok : InspMark.Fail)
            InspVenue.beep(0)
        }
    }

    export function onA(): void {
        if (screenId == S_TITLE) {
            if (titleSel == 0) startEvent(game.runtime() + 7)
            else if (titleSel == 1) screenId = S_HELP
            else if (titleSel == 2) openGuide(S_TITLE)
            else {
                testLines = InspSelfTest.run()             // rules & robots
                const play = InspGameTest.run()            // gameplay
                testLines.push("")
                for (let i = 0; i < play.length; i++) testLines.push(play[i])
                testTop = 0
                screenId = S_TEST
            }
        } else if (screenId == S_INSPECT) useAtCursor()
        else if (screenId == S_BOARD) {
            if (bSel < inspRuleCount()) {
                setMark(bSel, (marks[bSel] + 1) % 3)       // blank -> OK -> FAIL -> blank
                InspVenue.beep(0)
            } else submitBoard()
        }
        else if (screenId == S_RESULT) nextRobot()
        else if (screenId == S_END) screenId = S_TITLE
        else if (screenId == S_GUIDE) guidePage = clamp(guidePage + 1, 0, InspGuide.pageCount() - 1)
        else if (screenId == S_HELP) screenId = S_TITLE
    }

    export function onB(): void {
        if (screenId == S_INSPECT) openBoard()
        else if (screenId == S_BOARD) screenId = S_INSPECT
        else if (screenId == S_GUIDE) screenId = guideBack
        else if (screenId == S_TEST || screenId == S_HELP) screenId = S_TITLE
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

    function hint(img: Image, t: string, c: number): void {
        img.fillRect(0, 112, 160, 8, DARK)
        img.print(t, 2, 112, c, image.font8)
    }

    // far view of the hall (title + end screens)
    function drawStage(img: Image, ms: number): void {
        InspVenue.drawHall(img, ms)
        InspVenue.drawTicker(img, tickerText(), ms, 46)
        InspVenue.drawInspectionArea(img)
    }

    // close-up at the inspection table, with the robot
    function drawTable(img: Image, ms: number, hi: number, hiColor: number): void {
        InspVenue.drawCloseUp(img, tickerText(), ms)
        const r = robots[idx]
        img.print("TEAM", 2, 56, WHITE, image.font8)
        img.print(r.team, 2, 65, WHITE, image.font8)
        img.print(inspColorName(r.alliance), 2, 74, r.alliance == InspColor.Red ? RED : LIGHT_BLUE, image.font8)
        InspVenue.drawQueue(img, robots.length - idx - 1)
        InspVenue.drawRobot(img, r, ROBOT_CX, ROBOT_BASE, showBox, hi, hiColor)
    }

    function draw(img: Image): void {
        const ms = game.runtime()
        img.fill(BLACK)
        if (screenId == S_TITLE) drawTitle(img, ms)
        else if (screenId == S_INSPECT) drawInspect(img, ms)
        else if (screenId == S_BOARD) drawBoard(img, ms)
        else if (screenId == S_RESULT) drawResult(img, ms)
        else if (screenId == S_END) drawEnd(img, ms)
        else if (screenId == S_GUIDE) drawGuide(img)
        else if (screenId == S_HELP) drawHelp(img)
        else drawTest(img)
    }

    function drawTitle(img: Image, ms: number): void {
        img.fillRect(0, 0, 160, 10, DARK)
        center(img, "V5RC OVERRIDE 2026-27", 1, WHITE)
        drawStage(img, ms)
        box(img, 20, 56, 120, 54, YELLOW)
        center(img, "ROBOT INSPECTOR 2", 59, YELLOW)
        const items = titleItems()
        for (let i = 0; i < items.length; i++) {
            const y = 70 + i * 9
            if (i == titleSel) img.fillRect(22, y - 1, 116, 9, DARK)
            center(img, items[i], y, i == titleSel ? WHITE : GREY)
        }
        hint(img, "Up/Down choose   A = go", WHITE)
    }

    function drawCursor(img: Image): void {
        const x = Math.floor(curX)
        const y = Math.floor(curY)
        if (held >= 0) InspVenue.drawToolIcon(img, held, x + 4, y + 5)   // the tool you are dragging
        for (let i = 0; i < 6; i++) img.drawLine(x, y + i, x + i, y + i, WHITE)
        img.drawLine(x - 1, y - 1, x - 1, y + 6, BLACK)
        img.drawLine(x, y - 1, x + 7, y + 6, BLACK)
        img.drawLine(x, y + 6, x + 6, y + 6, BLACK)
        img.fillRect(x + 2, y + 6, 2, 3, WHITE)
    }

    function inspectHint(): string {
        const slot = hoverSlot()
        if (slot >= 0) return inspToolHint(slot)
        const part = hoverPart()
        if (part >= 0) {
            if (held < 0) return inspPartName(part) + ": pick a tool"
            return inspPartName(part) + ": A = " + inspToolShort(held)
        }
        return "Clues " + clues.length + "/" + cluesNeeded() + "  B = checklist"
    }

    function drawInspect(img: Image, ms: number): void {
        header(img)
        const part = hoverPart()
        let hiColor = YELLOW
        if (held >= 0 && part >= 0) hiColor = inspToolWorksOn(held, part) ? GREEN : RED
        drawTable(img, ms, held >= 0 ? part : -1, hiColor)
        // reading panel: at the top, or lower down when the hand is up there
        if (panel.length > 0) {
            const py = curY < 47 ? 50 : 10
            box(img, 2, py, 156, 4 + panel.length * 8, YELLOW)
            for (let i = 0; i < panel.length; i++) {
                img.print(panel[i], 4, py + 2 + i * 8, i == 0 ? YELLOW : WHITE, image.font8)
            }
        }
        // toolbar
        img.fillRect(0, TOOLBAR_Y, 160, 16, BLACK)
        const slot = hoverSlot()
        for (let t = 0; t < inspToolCount(); t++) {
            const x = t * 20
            if (t == held) {
                img.fillRect(x, TOOLBAR_Y, 20, 16, DARK)
                img.drawRect(x, TOOLBAR_Y, 20, 16, WHITE)
            } else if (t == slot) {
                img.drawRect(x, TOOLBAR_Y, 20, 16, GREY)
            }
            if (t != held) InspVenue.drawToolIcon(img, t, x + 2, TOOLBAR_Y + 2)
        }
        drawCursor(img)
        hint(img, inspectHint(), WHITE)
    }

    function drawBoard(img: Image, ms: number): void {
        const r = robots[idx]
        img.fill(BROWN)
        img.fillRect(6, 4, 148, 106, WHITE)                 // paper
        img.fillRect(60, 1, 40, 6, GREY)                    // clip
        img.drawRect(60, 1, 40, 6, DARK)
        center(img, "CHECKLIST TEAM " + r.team, 9, BLACK)
        const count = inspRuleCount()
        for (let i = 0; i < BOARD_ROWS; i++) {
            const o = bTop + i
            if (o > count) break
            const y = 20 + i * 10
            if (o == bSel) img.fillRect(8, y - 1, 144, 10, LIGHT_BLUE)
            if (o < count) {
                img.drawRect(10, y, 8, 8, BLACK)
                const m = marks[o]
                if (m == InspMark.Ok) {
                    img.drawLine(11, y + 4, 13, y + 6, GREEN)
                    img.drawLine(13, y + 6, 16, y + 1, GREEN)
                    img.drawLine(11, y + 3, 13, y + 5, GREEN)
                    img.drawLine(13, y + 5, 16, y, GREEN)
                } else if (m == InspMark.Fail) {
                    img.drawLine(11, y + 1, 16, y + 6, RED)
                    img.drawLine(16, y + 1, 11, y + 6, RED)
                }
                img.print(inspRuleName(o), 22, y, BLACK, image.font8)
            } else {
                const n = markedCount()
                img.print("SIGN & SUBMIT " + n + "/" + count, 22, y, n == count ? GREEN : GREY, image.font8)
            }
        }
        if (bTop > 0) img.print("^", 146, 20, GREY, image.font8)
        if (bTop + BOARD_ROWS <= count) img.print("v", 146, 100, GREY, image.font8)
        if (boardMsg.length > 0 && ms < boardMsgUntil) hint(img, boardMsg, RED)
        else hint(img, "A </> = mark   B = robot", WHITE)
    }

    function drawResult(img: Image, ms: number): void {
        header(img)
        drawTable(img, ms, -1, YELLOW)
        box(img, 2, 12, 156, 6 + resultLines.length * 9, resultColor)
        for (let i = 0; i < resultLines.length; i++) {
            img.print(resultLines[i], 4, 15 + i * 9, i == 0 ? resultColor : WHITE, image.font8)
        }
        hint(img, "A = next robot", WHITE)
    }

    function drawEnd(img: Image, ms: number): void {
        header(img)
        drawStage(img, ms)
        box(img, 6, 14, 148, 82, YELLOW)
        center(img, "EVENT COMPLETE", 17, YELLOW)
        center(img, "Perfect: " + perfect + " / " + ROBOTS_PER_EVENT, 30, WHITE)
        center(img, "Right verdict: " + rightVerdict, 40, GREY)
        center(img, "Score: " + score, 52, WHITE)
        center(img, "RANK", 66, GREY)
        center(img, rating(), 76, perfect >= 6 ? GREEN : YELLOW)
        hint(img, "A = back to title", WHITE)
    }

    function drawPage(img: Image, lines: string[]): void {
        img.fill(BROWN)
        img.fillRect(4, 3, 152, 106, TAN)
        img.drawRect(4, 3, 152, 106, BLACK)
        img.print(lines[0], 8, 6, BROWN, image.font8)
        img.drawLine(8, 15, 151, 15, BROWN)
        for (let i = 1; i < lines.length; i++) img.print(lines[i], 8, 9 + i * 9, BLACK, image.font8)
    }

    function drawGuide(img: Image): void {
        drawPage(img, InspGuide.page(guidePage))
        hint(img, "</> page " + (guidePage + 1) + "/" + InspGuide.pageCount() + "  B = close", WHITE)
    }

    function drawHelp(img: Image): void {
        drawPage(img, helpLines())
        hint(img, "A or B = back", WHITE)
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
        hint(img, "Up/Down scroll  B = back", WHITE)
    }
}