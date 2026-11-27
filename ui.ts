// =============================================================
// ui.ts  -  On-screen button panel, result screen and drawing
// Screen is 160 x 120. font8 = 6 px wide, 8 px tall.
//
//  [ <   RED QUADRANT 1   > ]      zone picker
//  [RY x0][BY x0][YY x0][RB x0]    pins, both halves visible
//  [R  x0 ][B  x0 ][Y  x0 ]        pins, only one half visible
//  [     TOGGLE: NEUTRAL    ]      (Midfield: robot buttons)
//  [ AUTON: NONE][MODE:MATCH]
//  [   RESULT   ][  CLEAR   ]
// =============================================================

class OvButton {
    label: () => string
    bg: () => number
    fg: () => number
    hint1: string
    hint2: string
    iconTop: number      // pin icon top half color (-1 = no icon)
    iconBottom: number   // pin icon bottom half color (-1 = hidden half)
    press: () => void
    change: (d: number) => void
    x: number
    y: number
    w: number
    h: number

    constructor(label: () => string, hint1: string, hint2: string) {
        this.label = label
        this.hint1 = hint1
        this.hint2 = hint2
        this.bg = () => 12
        this.fg = () => 1
        this.iconTop = -1
        this.iconBottom = -1
        this.press = () => { }
        this.change = (d: number) => { }
        this.x = 0
        this.y = 0
        this.w = 0
        this.h = 0
    }
}

// One line on the result / help screens
class OvLine {
    left: string
    right: string
    color: number
    constructor(left: string, right: string, color: number) {
        this.left = left
        this.right = right
        this.color = color
    }
}

namespace OvUI {
    // Arcade palette colors
    const WHITE = 1
    const RED = 2
    const YELLOW = 5
    const GREEN = 7
    const BLUE = 8
    const LIGHT_BLUE = 9
    const GREY = 11
    const DARK = 12
    const BLACK = 15

    const CHAR_W = 6
    const TOP_Y = 13
    const ROW_STEP = 14
    const BTN_H = 12
    const GAP = 2
    const SCREEN_HELP = 0
    const SCREEN_PANEL = 1
    const SCREEN_RESULT = 2

    // No initializers here on purpose: init() sets everything,
    // so file order inside MakeCode never matters.
    let state: OvState
    let rows: OvButton[][]
    let cRow: number
    let cCol: number
    let zoneIdx: number
    let screenId: number
    let lines: OvLine[]
    let lineTop: number

    export function init(s: OvState): void {
        state = s
        cRow = 1
        cCol = 0
        zoneIdx = 0
        lineTop = 0
        lines = []
        screenId = SCREEN_PANEL
        build()
        scene.setBackgroundColor(BLACK)
        scene.createRenderable(100, (target: Image, camera: scene.Camera) => {
            draw(target)
        })
    }

    // ---------- helpers ----------
    function clamp(v: number, lo: number, hi: number): number {
        if (v < lo) return lo
        if (v > hi) return hi
        return v
    }

    function cycle(v: number, d: number, n: number): number {
        return ((v + d) % n + n) % n
    }

    function sideColor(s: OvSide): number {
        if (s == OvSide.Red) return RED
        if (s == OvSide.Blue) return BLUE
        return YELLOW
    }

    function textW(t: string): number {
        return t.length * CHAR_W
    }

    function zone(): OvZone {
        return state.zones[zoneIdx]
    }

    // Lay out one row of buttons evenly across the screen
    function addRow(btns: OvButton[]): void {
        const y = TOP_Y + rows.length * ROW_STEP
        const w = Math.idiv(156 - GAP * (btns.length - 1), btns.length)
        for (let i = 0; i < btns.length; i++) {
            btns[i].x = 2 + i * (w + GAP)
            btns[i].y = y
            btns[i].w = w
            btns[i].h = BTN_H
        }
        rows.push(btns)
    }

    // A button that asks "how many pins?" with the number pad
    function pinButton(top: number, bottom: number, hint1: string, max: number,
        ask: string, get: () => number, set: (v: number) => void): OvButton {
        const b = new OvButton(() => "x" + get(), hint1, "A = type number of pins")
        b.iconTop = top
        b.iconBottom = bottom
        b.press = () => {
            const n = game.askForNumber(ask + " pins? max " + max, 2)
            set(clamp(n, 0, max))
        }
        return b
    }

    // ---------- build the button panel for the current zone / mode ----------
    function build(): void {
        rows = []
        const skills = state.mode == OvMode.Skills

        // Row 0: zone picker
        const zb = new OvButton(() => "<  " + zone().name + "  >",
            "Which part of the field", "</> or A = next area")
        zb.bg = () => sideColor(zone().color)
        zb.fg = () => zone().color == OvSide.Neutral ? BLACK : WHITE
        zb.change = (d: number) => {
            zoneIdx = cycle(zoneIdx, d, state.zones.length)
            build()
        }
        zb.press = () => zb.change(1)
        addRow([zb])

        // Row 1: whole pins, both halves visible
        addRow([
            pinButton(RED, YELLOW, "Red/Yellow, both visible", OvLimit.RedYellow, "Red/Yel",
                () => zone().ry, (v: number) => { zone().ry = v }),
            pinButton(LIGHT_BLUE, YELLOW, "Blue/Yellow, both visible", OvLimit.BlueYellow, "Blue/Yel",
                () => zone().by, (v: number) => { zone().by = v }),
            pinButton(YELLOW, YELLOW, "Yellow/Yellow, both vis.", OvLimit.YellowYellow, "Yel/Yel",
                () => zone().yy, (v: number) => { zone().yy = v }),
            pinButton(RED, LIGHT_BLUE, "Red/Blue, both visible", OvLimit.RedBlue, "Red/Blue",
                () => zone().rb, (v: number) => { zone().rb = v })
        ])

        // Row 2: pins with one half hidden inside a Cup
        addRow([
            pinButton(RED, -1, "Only RED half visible", 24, "Red half",
                () => zone().rh, (v: number) => { zone().rh = v }),
            pinButton(LIGHT_BLUE, -1, "Only BLUE half visible", 24, "Blue half",
                () => zone().bh, (v: number) => { zone().bh = v }),
            pinButton(YELLOW, -1, "Only YELLOW half visible", 40, "Yel half",
                () => zone().yh, (v: number) => { zone().yh = v })
        ])

        // Row 3: toggle (Quadrant) or robots (Midfield)
        if (!zone().isMidfield) {
            const tb = new OvButton(() => "TOGGLE: " + ovSideName(zone().toggle),
                skills ? "Must match quadrant color" : "Toggle color at the end",
                "A or </> = change color")
            tb.bg = () => sideColor(zone().toggle)
            tb.fg = () => zone().toggle == OvSide.Neutral ? BLACK : WHITE
            tb.change = (d: number) => { zone().toggle = cycle(zone().toggle, d, 3) }
            tb.press = () => tb.change(1)
            addRow([tb])
        } else if (!skills) {
            const rr = new OvButton(() => "RED BOTS " + state.redRobotsMid,
                "Red robots in Midfield", "A = change (0-2)")
            rr.bg = () => RED
            rr.press = () => { state.redRobotsMid = cycle(state.redRobotsMid, 1, 3) }
            const br = new OvButton(() => "BLUE BOTS " + state.blueRobotsMid,
                "Blue robots in Midfield", "A = change (0-2)")
            br.bg = () => BLUE
            br.press = () => { state.blueRobotsMid = cycle(state.blueRobotsMid, 1, 3) }
            addRow([rr, br])
        } else {
            const sr = new OvButton(() => "ROBOT IN MID: " + (state.skillsRobotMid > 0 ? "YES" : "NO"),
                "Robot ends in Midfield?", "A or </> = change")
            sr.change = (d: number) => { state.skillsRobotMid = state.skillsRobotMid > 0 ? 0 : 1 }
            sr.press = () => sr.change(1)
            addRow([sr])
        }

        // Row 4: auton + mode
        const mb = new OvButton(() => skills ? "MODE: SKILLS" : "MODE: MATCH",
            "Match or Skills scoring", "A = switch mode")
        mb.press = () => {
            state.mode = state.mode == OvMode.Match ? OvMode.Skills : OvMode.Match
            build()
        }
        if (!skills) {
            const ab = new OvButton(() => "AUTON:" + ovAutonName(state.auton),
                "Who won Autonomous?", "A = change")
            ab.press = () => { state.auton = cycle(state.auton, 1, 4) }
            addRow([ab, mb])
        } else {
            addRow([mb])
        }

        // Row 5: result + clear
        const res = new OvButton(() => "RESULT", "See the final score", "A = calculate")
        res.bg = () => GREEN
        res.fg = () => BLACK
        res.press = () => openResult()
        const clr = new OvButton(() => "CLEAR", "Erase everything", "A = clear all")
        clr.bg = () => GREY
        clr.press = () => {
            if (game.ask("Clear all values?")) {
                state.reset()
                zoneIdx = 0
                build()
            }
        }
        addRow([res, clr])

        cRow = clamp(cRow, 0, rows.length - 1)
        cCol = clamp(cCol, 0, rows[cRow].length - 1)
    }

    function selected(): OvButton {
        return rows[cRow][cCol]
    }

    // ---------- input ----------
    export function move(dir: number): void {
        if (screenId != SCREEN_PANEL) {
            lineTop = clamp(lineTop + dir, 0, Math.max(0, lines.length - 9))
            return
        }
        const cx = selected().x + Math.idiv(selected().w, 2)
        cRow = clamp(cRow + dir, 0, rows.length - 1)
        // pick the button in the new row closest to the old one
        let best = 0
        let bestDist = 9999
        for (let i = 0; i < rows[cRow].length; i++) {
            const b = rows[cRow][i]
            const d = Math.abs(b.x + Math.idiv(b.w, 2) - cx)
            if (d < bestDist) { bestDist = d; best = i }
        }
        cCol = best
    }

    export function side(dir: number): void {
        if (screenId != SCREEN_PANEL) return
        if (rows[cRow].length == 1) selected().change(dir)
        else cCol = clamp(cCol + dir, 0, rows[cRow].length - 1)
    }

    export function pressA(): void {
        if (screenId != SCREEN_PANEL) {
            screenId = SCREEN_PANEL
            return
        }
        selected().press()
    }

    export function pressB(): void {
        if (screenId == SCREEN_PANEL) openResult()
        else screenId = SCREEN_PANEL
    }

    // ---------- result & help ----------
    export function openResult(): void {
        const r = ovCompute(state)
        lines = []
        if (state.mode == OvMode.Match) {
            const red = r.redTotal()
            const blue = r.blueTotal()
            lines.push(new OvLine("RED", "" + red, RED))
            lines.push(new OvLine("BLUE", "" + blue, LIGHT_BLUE))
            if (red > blue) lines.push(new OvLine("RED WINS BY " + (red - blue), "", RED))
            else if (blue > red) lines.push(new OvLine("BLUE WINS BY " + (blue - red), "", LIGHT_BLUE))
            else lines.push(new OvLine("TIE", "", WHITE))
            lines.push(new OvLine("-- RED --", "", RED))
            lines.push(new OvLine(" Red halves " + r.redHalves + "x5", "" + r.redPinPts, WHITE))
            lines.push(new OvLine(" Owned yellow", "" + r.redYellowPts, WHITE))
            lines.push(new OvLine(" Midfield bots", "" + r.redMidPts, WHITE))
            lines.push(new OvLine(" Auton bonus", "" + r.redAutonPts, WHITE))
            lines.push(new OvLine("-- BLUE --", "", LIGHT_BLUE))
            lines.push(new OvLine(" Blue halves " + r.blueHalves + "x5", "" + r.bluePinPts, WHITE))
            lines.push(new OvLine(" Owned yellow", "" + r.blueYellowPts, WHITE))
            lines.push(new OvLine(" Midfield bots", "" + r.blueMidPts, WHITE))
            lines.push(new OvLine(" Auton bonus", "" + r.blueAutonPts, WHITE))
        } else {
            lines.push(new OvLine("SKILLS SCORE", "" + r.skillsTotal(), GREEN))
            lines.push(new OvLine(" Red/blue halves", "" + r.skillPinPts, WHITE))
            lines.push(new OvLine(" Owned yellow", "" + r.skillYellowPts, WHITE))
            lines.push(new OvLine(" Midfield robot", "" + r.skillMidPts, WHITE))
        }
        lines.push(new OvLine("-- YELLOW OWNER --", "", YELLOW))
        for (let i = 0; i < state.zones.length; i++) {
            const owner = r.owners[i]
            let who = ovSideName(owner)
            let col = owner == OvSide.Blue ? LIGHT_BLUE : sideColor(owner)
            if (state.mode == OvMode.Skills) {
                who = owner == OvSide.Neutral ? "NONE" : "TEAM"
                col = WHITE
            }
            lines.push(new OvLine(" " + state.zones[i].name, who, col))
        }
        lines.push(new OvLine("Halves not scoring", "" + r.unscoredHalves, GREY))
        for (let i = 0; i < r.warnings.length; i++) {
            lines.push(new OvLine("! TOO MANY: " + r.warnings[i], "", YELLOW))
        }
        lineTop = 0
        screenId = SCREEN_RESULT
    }

    export function openHelp(): void {
        lines = []
        lines.push(new OvLine("HOW TO USE", "A=START", YELLOW))
        lines.push(new OvLine("1 Pick an area at the top", "", WHITE))
        lines.push(new OvLine("2 Press a pin button, type", "", WHITE))
        lines.push(new OvLine("  how many pins are there", "", WHITE))
        lines.push(new OvLine("3 Set the toggle color", "", WHITE))
        lines.push(new OvLine("4 Repeat for each area", "", WHITE))
        lines.push(new OvLine("5 Press RESULT", "", GREEN))
        lines.push(new OvLine("Grey box = half in a Cup", "", GREY))
        lines.push(new OvLine("(hidden halves score 0)", "", GREY))
        lineTop = 0
        screenId = SCREEN_HELP
    }

    // ---------- drawing ----------
    function draw(img: Image): void {
        img.fill(BLACK)
        img.fillRect(0, 0, 160, 11, DARK)
        img.print("OVERRIDE CALC", 2, 2, WHITE, image.font8)
        const modeText = state.mode == OvMode.Match ? "MATCH" : "SKILLS"
        img.print(modeText, 158 - textW(modeText), 2, YELLOW, image.font8)

        if (screenId == SCREEN_PANEL) {
            drawPanel(img)
            drawHint(img, selected().hint1, selected().hint2)
        } else {
            drawLines(img)
            drawHint(img, "Up/Down = scroll", "A or B = back to buttons")
        }
    }

    function drawPanel(img: Image): void {
        for (let r = 0; r < rows.length; r++) {
            for (let c = 0; c < rows[r].length; c++) {
                drawButton(img, rows[r][c], r == cRow && c == cCol)
            }
        }
    }

    function drawButton(img: Image, b: OvButton, isSel: boolean): void {
        img.fillRect(b.x, b.y, b.w, b.h, b.bg())
        const label = b.label()
        if (b.iconTop >= 0) {
            // little pin: top half color, bottom half color or grey outline (hidden)
            const ix = b.x + 4
            const iy = b.y + 1
            img.fillRect(ix, iy, 5, 5, b.iconTop)
            if (b.iconBottom >= 0) img.fillRect(ix, iy + 5, 5, 5, b.iconBottom)
            else img.drawRect(ix, iy + 5, 5, 5, GREY)
            img.print(label, ix + 8, b.y + 2, b.fg(), image.font8)
        } else {
            img.print(label, b.x + Math.idiv(b.w - textW(label), 2), b.y + 2, b.fg(), image.font8)
        }
        if (isSel) {
            img.drawRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, WHITE)
            img.drawRect(b.x, b.y, b.w, b.h, BLACK)
        }
    }

    function drawLines(img: Image): void {
        for (let i = 0; i < 9; i++) {
            const idx = lineTop + i
            if (idx >= lines.length) break
            const ln = lines[idx]
            const y = TOP_Y + i * 9
            img.print(ln.left, 2, y, ln.color, image.font8)
            if (ln.right.length > 0) img.print(ln.right, 158 - textW(ln.right), y, ln.color, image.font8)
        }
    }

    function drawHint(img: Image, a: string, b: string): void {
        img.fillRect(0, 98, 160, 22, DARK)
        img.print(a, 2, 100, WHITE, image.font8)
        img.print(b, 2, 110, GREY, image.font8)
    }
}