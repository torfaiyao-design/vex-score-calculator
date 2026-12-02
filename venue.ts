// =============================================================
// venue.ts  -  Drawing: the competition hall, inspection table,
// robots, tool icons and sounds. Everything is drawn with code,
// so there are no image assets to copy.
// =============================================================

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
    export function drawTicker(img: Image, text: string, ms: number): void {
        img.fillRect(0, 46, 160, 8, BLACK)
        const loop = text + text
        const start = Math.idiv(ms, 160) % text.length
        img.print(loop.substr(start, 26), 2, 46, YELLOW, image.font8)
    }

    // ---------- inspection area: curtain, sign, table ----------
    export function drawInspectionArea(img: Image): void {
        img.fillRect(0, 54, 160, 34, PURPLE)
        for (let x = 4; x < 160; x += 8) img.drawLine(x, 54, x, 87, DARK)
        img.fillRect(0, 88, 160, 8, TAN)
        img.drawLine(0, 88, 159, 88, WHITE)
        img.drawLine(0, 95, 159, 95, BROWN)
    }

    // ---------- a robot, side view, 2 pixels per inch ----------
    export function drawRobot(img: Image, r: InspRobot, cx: number, baseY: number, showBox: boolean): void {
        const w = Math.idiv(r.lengthT * 2, 10)
        const h = Math.idiv(r.heightT * 2, 10)
        const x0 = cx - Math.idiv(w, 2)
        const top = baseY - h
        const metal = r.betaPart ? WHITE : GREY
        const accent = [ORANGE, TEAL, YELLOW, GREEN, PINK, RED]
        const acc = r.printed3D ? ORANGE : accent[r.designId % 6]

        // tower / lift
        const tx = x0 + Math.idiv(w, 3)
        img.fillRect(tx, top, 3, h - 6, metal)
        img.fillRect(tx, top, Math.idiv(w, 2), 3, metal)
        // intake / claw at the front
        if (r.designId == 4) {
            img.fillRect(x0 + w - 6, top + 3, 4, 8, acc)
            img.fillRect(x0 + w - 10, top + 3, 4, 2, WHITE)   // pneumatic cylinder
        } else {
            img.fillRect(x0 + w - 5, baseY - 18, 4, 10, acc)
        }
        if (r.pneumatics && r.designId != 4) img.fillRect(tx + 4, top + 6, 6, 2, WHITE)
        if (r.gauge) img.fillCircle(tx + 6, top + 11, 2, WHITE)
        // chassis
        img.fillRect(x0, baseY - 9, w, 4, metal)
        // wheels
        img.fillCircle(x0 + 4, baseY - 4, 4, BLACK)
        img.fillCircle(x0 + w - 5, baseY - 4, 4, BLACK)
        if (r.designId == 5) img.fillCircle(cx, baseY - 4, 4, BLACK)
        img.fillCircle(x0 + 4, baseY - 4, 1, GREY)
        img.fillCircle(x0 + w - 5, baseY - 4, 1, GREY)
        // brain(s)
        for (let i = 0; i < r.brains; i++) {
            img.fillRect(x0 + 2 + i * 9, baseY - 17, 8, 7, BLACK)
            img.fillRect(x0 + 3 + i * 9, baseY - 16, 6, 4, LIGHT_BLUE)
        }
        // battery (or two)
        for (let i = 0; i < r.batteries; i++) img.fillRect(cx - 3 + i * 7, baseY - 13, 6, 4, DARK)
        // license plate on the side we see
        if (r.plateCount > 0) {
            img.fillRect(x0 + 1, baseY - 9, 12, 4, r.plateColor == InspColor.Red ? RED : BLUE)
            img.drawLine(x0 + 3, baseY - 7, x0 + 10, baseY - 7, r.plateText == "WHITE" ? WHITE : YELLOW)
        }
        // odd parts the visual check can find
        if (r.extraBoard.length > 0) img.fillRect(cx + 4, baseY - 20, 6, 4, GREEN)
        if (r.speaker) img.fillCircle(tx - 4, baseY - 14, 2, BLACK)
        if (!r.powerOk) img.fillRect(x0 + 1, baseY - 18, 10, 9, acc)   // part covering the brain

        // the 18 x 18 inch sizing box
        if (showBox) {
            for (let i = 0; i < 36; i += 3) {
                img.fillRect(cx - 18 + i, baseY - 36, 2, 1, YELLOW)
                img.fillRect(cx - 18, baseY - 36 + i, 1, 2, YELLOW)
                img.fillRect(cx + 18, baseY - 36 + i, 1, 2, YELLOW)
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
            img.drawLine(x + 1, y + 6, x + 4, y + 9, GREEN)
            img.drawLine(x + 4, y + 9, x + 8, y + 2, GREEN)
            img.drawLine(x + 10, y + 3, x + 15, y + 9, RED)
            img.drawLine(x + 15, y + 3, x + 10, y + 9, RED)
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
        else music.playTone(196, 250)                    // wrong
    }
}