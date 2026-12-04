// =============================================================
// venue.ts  -  Drawing: the competition hall, the inspection
// table close-up, robots, tool icons and sounds.
// v2: robots are drawn bigger (2.5 px per inch) and every part
// has a "hit box", so the player can aim a tool at one part.
// Everything is drawn with code, so there are no image assets.
// =============================================================

// The parts of a robot you can aim a tool at
enum InspPart {
    Drive = 0,      // chassis + wheels
    Lift = 1,       // tower and arm
    Intake = 2,     // intake rollers or claw (custom plastic lives here)
    Brain = 3,
    Battery = 4,
    Plate = 5,      // license plate
    Air = 6,        // pneumatic cylinder + pressure gauge
    Extra = 7,      // a strange green board (only on some robots)
    Speaker = 8     // a round module (only on some robots)
}
// "no part" is always -1

function inspPartCount(): number {
    return 9
}

// Names shown when the hand hovers a part. Odd parts get plain
// names on purpose, so the player still has to LOOK at them.
function inspPartName(p: number): string {
    if (p == InspPart.Drive) return "DRIVETRAIN"
    if (p == InspPart.Lift) return "LIFT"
    if (p == InspPart.Intake) return "INTAKE"
    if (p == InspPart.Brain) return "BRAIN"
    if (p == InspPart.Battery) return "BATTERY"
    if (p == InspPart.Plate) return "PLATE"
    if (p == InspPart.Air) return "PNEUMATICS"
    if (p == InspPart.Extra) return "GREEN BOX"
    if (p == InspPart.Speaker) return "ROUND PART"
    return ""
}

// One rectangle of a part. A part can have more than one.
class InspBox {
    part: number
    x: number
    y: number
    w: number
    h: number
    constructor(part: number, x: number, y: number, w: number, h: number) {
        this.part = part
        this.x = x
        this.y = y
        this.w = w
        this.h = h
    }
}

// Where the big pieces of a robot are. Used by BOTH drawing and
// aiming, so what you see is always what you can hit.
class InspGeo {
    x0: number      // left edge
    w: number       // length in pixels
    h: number       // height in pixels
    top: number     // top edge
    tx: number      // x of the lift tower
    airY: number    // y of the pneumatic cylinder
    batX: number    // x of the first battery
}

namespace InspVenue {
    // Arcade palette
    const WHITE = 1
    const RED = 2
    const PINK = 3
    const ORANGE = 4
    const YELLOW = 5
    const TEAL = 6
    const GREEN = 7
    const BLUE = 8
    const LIGHT_BLUE = 9
    const PURPLE = 10
    const GREY = 11
    const DARK = 12
    const TAN = 13
    const BROWN = 14
    const BLACK = 15

    // ---------- the hall: crowd, banners, scoreboard, field ----------
    export function drawHall(img: Image, ms: number): void {
        img.fillRect(0, 10, 160, 36, DARK)
        // ceiling lights
        for (let x = 6; x < 160; x += 16) img.fillRect(x, 10, 3, 1, YELLOW)
        // crowd in the stands, with a "wave" moving through it
        const crowd = [RED, LIGHT_BLUE, YELLOW, GREEN, WHITE, PINK]
        const wave = Math.idiv(ms, 90) % 60
        for (let y = 14; y <= 26; y += 3) {
            for (let x = 1; x < 92; x += 3) {
                const h = (x * 7 + y * 13) % 11
                if (h == 0) continue
                const lift = Math.abs(x - wave) < 4 ? 1 : 0
                img.fillRect(x, y - lift, 2, 2, crowd[h % 6])
            }
        }
        // banners
        img.fillRect(2, 31, 32, 10, RED)
        img.print("V5RC", 6, 32, WHITE, image.font8)
        img.fillRect(37, 31, 54, 10, BLUE)
        img.print("OVERRIDE", 40, 32, WHITE, image.font8)
        // live scoreboard of the match being played
        const t = Math.idiv(ms, 2500)
        img.fillRect(94, 12, 34, 19, BLACK)
        img.drawRect(94, 12, 34, 19, GREY)
        img.print("R" + (40 + (t * 7) % 60), 97, 13, RED, image.font8)
        img.print("B" + (35 + (t * 5) % 60), 97, 22, LIGHT_BLUE, image.font8)
        img.print("Q" + (12 + Math.idiv(t, 8) % 40), 94, 34, GREY, image.font8)
        // the field in the distance, two robots driving
        img.fillRect(131, 13, 27, 27, GREY)
        img.drawRect(131, 13, 27, 27, WHITE)
        img.drawLine(131, 26, 157, 26, WHITE)
        const p = Math.idiv(ms, 60) % 36
        const tri = p < 18 ? p : 36 - p
        img.fillRect(133 + tri, 16, 4, 4, RED)
        img.fillRect(151 - tri, 33, 4, 4, BLUE)
    }

    // ---------- announcer ticker ----------
    export function drawTicker(img: Image, text: string, ms: number, y: number): void {
        img.fillRect(0, y, 160, 8, BLACK)
        const loop = text + text
        const start = Math.idiv(ms, 160) % text.length
        img.print(loop.substr(start, 26), 2, y, YELLOW, image.font8)
    }

    // ---------- inspection area seen from far away (title/end) ----------
    export function drawInspectionArea(img: Image): void {
        img.fillRect(0, 54, 160, 34, PURPLE)
        for (let x = 4; x < 160; x += 8) img.drawLine(x, 54, x, 87, DARK)
        img.fillRect(0, 88, 160, 8, TAN)
        img.drawLine(0, 88, 159, 88, WHITE)
        img.drawLine(0, 95, 159, 95, BROWN)
    }

    // ---------- close-up: you are standing at the inspection table ----------
    export function drawCloseUp(img: Image, ticker: string, ms: number): void {
        drawTicker(img, ticker, ms, 10)
        img.fillRect(0, 18, 160, 70, PURPLE)
        for (let x = 4; x < 160; x += 8) img.drawLine(x, 18, x, 87, DARK)
        img.fillRect(50, 20, 62, 10, BLACK)
        img.drawRect(50, 20, 62, 10, YELLOW)
        img.print("INSPECTION", 51, 21, YELLOW, image.font8)
        img.fillRect(0, 88, 160, 8, TAN)
        img.drawLine(0, 88, 159, 88, WHITE)
        img.drawLine(0, 95, 159, 95, BROWN)
    }

    // ---------- robot geometry (2.5 px per inch) ----------
    export function geo(r: InspRobot, cx: number, baseY: number): InspGeo {
        const g = new InspGeo()
        g.w = Math.idiv(r.lengthT, 4)
        g.h = Math.idiv(r.heightT, 4)
        g.x0 = cx - Math.idiv(g.w, 2)
        g.top = baseY - g.h
        g.tx = g.x0 + Math.idiv(g.w, 3)
        g.airY = Math.min(g.top + 5, baseY - 26)
        g.batX = g.x0 + 3 + r.brains * 10
        return g
    }

    // Hit boxes, in priority order: the first box that contains
    // a point wins. Small parts come first so they are never hidden.
    export function robotParts(r: InspRobot, cx: number, baseY: number): InspBox[] {
        const g = geo(r, cx, baseY)
        const out: InspBox[] = []
        if (r.speaker) out.push(new InspBox(InspPart.Speaker, g.tx - 7, baseY - 27, 7, 7))
        if (r.extraBoard.length > 0) out.push(new InspBox(InspPart.Extra, g.x0 + g.w - 16, baseY - 27, 8, 6))
        if (r.pneumatics) out.push(new InspBox(InspPart.Air, g.tx + 4, g.airY, 13, 6))
        if (r.plateCount > 0) out.push(new InspBox(InspPart.Plate, g.x0 + 1, baseY - 11, 14, 5))
        for (let i = 0; i < r.batteries; i++) out.push(new InspBox(InspPart.Battery, g.batX + i * 9, baseY - 18, 8, 6))
        if (!r.powerOk) out.push(new InspBox(InspPart.Brain, g.x0 + 1, baseY - 21, 13, 11))
        else for (let i = 0; i < r.brains; i++) out.push(new InspBox(InspPart.Brain, g.x0 + 2 + i * 10, baseY - 19, 9, 8))
        if (r.designId == 4) out.push(new InspBox(InspPart.Intake, g.x0 + g.w - 8, g.top + 4, 6, 11))
        else out.push(new InspBox(InspPart.Intake, g.x0 + g.w - 7, baseY - 25, 6, 14))
        out.push(new InspBox(InspPart.Lift, g.tx - 1, g.top, 6, g.h - 11))
        out.push(new InspBox(InspPart.Lift, g.tx, g.top - 1, Math.idiv(g.w, 2), 6))
        out.push(new InspBox(InspPart.Drive, g.x0, baseY - 11, g.w, 11))
        return out
    }

    // Which part is at this pixel? (-1 = none)
    export function partAt(r: InspRobot, cx: number, baseY: number, x: number, y: number): number {
        const boxes = robotParts(r, cx, baseY)
        for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i]
            if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b.part
        }
        return -1
    }

    // A pixel where aiming hits this part: [x, y], or [] if the
    // robot does not have it. Used by the tests and by aimAt().
    export function spotFor(r: InspRobot, cx: number, baseY: number, part: number): number[] {
        const boxes = robotParts(r, cx, baseY)
        for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i]
            if (b.part != part) continue
            const mx = b.x + Math.idiv(b.w, 2)
            const my = b.y + Math.idiv(b.h, 2)
            if (partAt(r, cx, baseY, mx, my) == part) return [mx, my]
            for (let y = b.y; y < b.y + b.h; y++) {
                for (let x = b.x; x < b.x + b.w; x++) {
                    if (partAt(r, cx, baseY, x, y) == part) return [x, y]
                }
            }
        }
        return []
    }

    // ---------- a robot, side view ----------
    // hi = part to outline (-1 = none), hiColor = outline color
    export function drawRobot(img: Image, r: InspRobot, cx: number, baseY: number,
        showBox: boolean, hi: number, hiColor: number): void {
        const g = geo(r, cx, baseY)
        const metal = r.betaPart ? WHITE : GREY
        const accent = [ORANGE, TEAL, YELLOW, GREEN, PINK, RED]
        const acc = r.printed3D ? ORANGE : accent[r.designId % 6]

        // tower / lift
        img.fillRect(g.tx, g.top, 4, g.h - 11, metal)
        img.fillRect(g.tx, g.top, Math.idiv(g.w, 2), 4, metal)
        // intake rollers or claw at the front
        if (r.designId == 4) {
            const cx0 = g.x0 + g.w - 8
            img.fillRect(cx0, g.top + 4, 6, 3, acc)
            img.fillRect(cx0, g.top + 12, 6, 3, acc)
            img.fillRect(cx0 + 4, g.top + 4, 2, 11, acc)
        } else {
            const ix = g.x0 + g.w - 7
            img.fillRect(ix, baseY - 25, 6, 14, acc)
            for (let y = baseY - 23; y < baseY - 11; y += 4) img.drawLine(ix, y, ix + 5, y, DARK)
        }
        // pneumatics: cylinder and (maybe) the pressure gauge
        if (r.pneumatics) {
            img.fillRect(g.tx + 4, g.airY + 1, 9, 3, WHITE)
            img.drawLine(g.tx + 4, g.airY + 2, g.tx + 12, g.airY + 2, GREY)
            if (r.gauge) {
                img.fillCircle(g.tx + 14, g.airY + 3, 2, WHITE)
                img.setPixel(g.tx + 14, g.airY + 2, BLACK)
            }
        }
        // chassis
        img.fillRect(g.x0, baseY - 11, g.w, 5, metal)
        // wheels
        img.fillCircle(g.x0 + 5, baseY - 5, 5, BLACK)
        img.fillCircle(g.x0 + g.w - 6, baseY - 5, 5, BLACK)
        if (r.designId == 5) img.fillCircle(cx, baseY - 5, 5, BLACK)
        img.fillCircle(g.x0 + 5, baseY - 5, 1, GREY)
        img.fillCircle(g.x0 + g.w - 6, baseY - 5, 1, GREY)
        if (r.designId == 5) img.fillCircle(cx, baseY - 5, 1, GREY)
        // brain(s) with a red power button
        for (let i = 0; i < r.brains; i++) {
            const bx = g.x0 + 2 + i * 10
            img.fillRect(bx, baseY - 19, 9, 8, BLACK)
            img.fillRect(bx + 1, baseY - 18, 7, 5, LIGHT_BLUE)
            img.setPixel(bx + 7, baseY - 12, RED)
        }
        // battery (or two)
        for (let i = 0; i < r.batteries; i++) {
            const bx = g.batX + i * 9
            img.fillRect(bx, baseY - 18, 8, 6, DARK)
            img.fillRect(bx + 1, baseY - 17, 3, 1, GREEN)
        }
        // license plate on the side we see
        if (r.plateCount > 0) {
            img.fillRect(g.x0 + 1, baseY - 11, 14, 5, r.plateColor == InspColor.Red ? RED : BLUE)
            img.drawLine(g.x0 + 3, baseY - 9, g.x0 + 12, baseY - 9, r.plateText == "WHITE" ? WHITE : YELLOW)
        }
        // odd parts the visual check can find
        if (r.extraBoard.length > 0) {
            const ex = g.x0 + g.w - 16
            img.fillRect(ex, baseY - 27, 8, 6, GREEN)
            img.drawLine(ex + 1, baseY - 25, ex + 6, baseY - 25, YELLOW)
        }
        if (r.speaker) {
            img.fillCircle(g.tx - 4, baseY - 24, 3, BLACK)
            img.fillCircle(g.tx - 4, baseY - 24, 1, GREY)
        }
        if (!r.powerOk) img.fillRect(g.x0 + 1, baseY - 21, 13, 11, acc)   // part covering the brain

        // outline the part under the hand
        if (hi >= 0) {
            const boxes = robotParts(r, cx, baseY)
            for (let i = 0; i < boxes.length; i++) {
                const b = boxes[i]
                if (b.part == hi) img.drawRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, hiColor)
            }
        }

        // the 18 x 18 inch sizing box (45 px)
        if (showBox) {
            for (let i = 0; i < 45; i += 3) {
                img.fillRect(cx - 22 + i, baseY - 45, 2, 1, YELLOW)
                img.fillRect(cx - 22, baseY - 45 + i, 1, 2, YELLOW)
                img.fillRect(cx + 23, baseY - 45 + i, 1, 2, YELLOW)
            }
        }
    }

    // small robots waiting in the queue
    export function drawQueue(img: Image, waiting: number): void {
        img.print("QUEUE", 126, 56, WHITE, image.font8)
        for (let i = 0; i < waiting && i < 6; i++) {
            const x = 128 + (i % 3) * 10
            const y = 68 + Math.idiv(i, 3) * 10
            img.fillRect(x, y, 7, 5, GREY)
            img.fillRect(x, y + 5, 2, 2, BLACK)
            img.fillRect(x + 5, y + 5, 2, 2, BLACK)
        }
    }

    // ---------- tool icons for the toolbar (16 x 12 area) ----------
    export function drawToolIcon(img: Image, tool: number, x: number, y: number): void {
        if (tool == InspTool.Size) {
            img.drawRect(x + 3, y + 3, 9, 8, YELLOW)
            img.drawLine(x + 3, y + 3, x + 6, y, YELLOW)
            img.drawLine(x + 11, y + 3, x + 14, y, YELLOW)
            img.drawLine(x + 6, y, x + 14, y, YELLOW)
        } else if (tool == InspTool.Motors) {
            img.fillRect(x + 3, y + 2, 9, 9, GREY)
            img.fillRect(x + 12, y + 5, 3, 2, WHITE)
            img.fillRect(x + 5, y + 4, 5, 2, BLACK)
        } else if (tool == InspTool.Brain) {
            img.fillRect(x + 2, y + 1, 12, 10, BLACK)
            img.drawRect(x + 2, y + 1, 12, 10, GREY)
            img.fillRect(x + 4, y + 3, 8, 6, LIGHT_BLUE)
        } else if (tool == InspTool.Plates) {
            img.fillRect(x + 1, y + 3, 14, 7, RED)
            img.drawLine(x + 4, y + 6, x + 11, y + 6, WHITE)
        } else if (tool == InspTool.Calipers) {
            img.fillRect(x + 2, y + 2, 12, 2, WHITE)
            img.fillRect(x + 3, y + 4, 2, 7, WHITE)
            img.fillRect(x + 10, y + 4, 2, 5, WHITE)
        } else if (tool == InspTool.Look) {
            img.fillCircle(x + 6, y + 5, 4, WHITE)
            img.fillCircle(x + 6, y + 5, 2, LIGHT_BLUE)
            img.drawLine(x + 9, y + 8, x + 13, y + 11, TAN)
        } else if (tool == InspTool.Guide) {
            img.fillRect(x + 3, y + 1, 10, 11, TAN)
            img.fillRect(x + 3, y + 1, 2, 11, BROWN)
            img.drawLine(x + 7, y + 4, x + 11, y + 4, BROWN)
            img.drawLine(x + 7, y + 7, x + 11, y + 7, BROWN)
        } else {
            // clipboard = the checklist board
            img.fillRect(x + 3, y + 1, 11, 11, BROWN)
            img.fillRect(x + 4, y + 3, 9, 8, WHITE)
            img.fillRect(x + 6, y, 5, 2, GREY)
            img.drawLine(x + 5, y + 5, x + 6, y + 6, GREEN)
            img.drawLine(x + 6, y + 6, x + 8, y + 4, GREEN)
            img.drawLine(x + 5, y + 8, x + 7, y + 10, RED)
            img.drawLine(x + 7, y + 8, x + 5, y + 10, RED)
        }
    }

    // ---------- sounds ----------
    let muted: boolean   // set by setMuted(); tests run silently

    export function setMuted(m: boolean): void {
        muted = m
    }

    export function beep(kind: number): void {
        if (muted) return
        if (kind == 0) music.playTone(988, 40)          // tool click
        else if (kind == 1) { music.playTone(784, 90); music.playTone(1175, 140) }   // correct
        else if (kind == 2) music.playTone(196, 250)     // wrong
        else music.playTone(330, 60)                     // tool used on the wrong spot
    }
}