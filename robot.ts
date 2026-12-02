// =============================================================
// robots.ts  -  Robot data + random robot generator
// Every robot starts LEGAL, then (maybe) one rule gets broken.
// Units: inches and watts are stored in TENTHS (183 = 18.3 in)
// to avoid decimal rounding problems. Plastic is in THOUSANDTHS.
// =============================================================

enum InspColor {
    Red = 0,
    Blue = 1
}

function inspColorName(c: InspColor): string {
    return c == InspColor.Red ? "RED" : "BLUE"
}

// Small seeded random generator, so the self-test is repeatable
class InspRng {
    seed: number
    constructor(seed: number) {
        this.seed = (Math.abs(Math.floor(seed)) % 2147483646) + 1
    }
    next(): number {
        this.seed = (this.seed * 16807) % 2147483647
        return this.seed
    }
    // whole number from lo to hi (both included)
    range(lo: number, hi: number): number {
        return lo + this.next() % (hi - lo + 1)
    }
    chance(percent: number): boolean {
        return this.range(1, 100) <= percent
    }
}

class InspRobot {
    team: string
    alliance: InspColor     // alliance for its next match
    designId: number
    design: string
    lengthT: number         // tenths of an inch
    widthT: number
    heightT: number
    drive11: number         // 11W motors in the drivetrain
    drive55: number         // 5.5W motors in the drivetrain
    other11: number         // 11W motors elsewhere
    other55: number         // 5.5W motors elsewhere
    brains: number
    extraBoard: string      // "" or another microcontroller
    batteries: number
    firmware: string
    plateCount: number
    plateSides: string
    plateColor: InspColor
    plateText: string
    plateHT: number         // plate height, tenths of an inch
    plateWT: number         // plate width, tenths of an inch
    plasticThou: number     // thickest custom plastic, 0 = none
    printed3D: boolean
    speaker: boolean
    betaPart: boolean
    pneumatics: boolean
    gauge: boolean
    powerOk: boolean

    constructor() {
        this.team = "0000A"
        this.alliance = InspColor.Red
        this.designId = 0
        this.design = ""
        this.lengthT = 170
        this.widthT = 170
        this.heightT = 170
        this.drive11 = 4
        this.drive55 = 0
        this.other11 = 2
        this.other55 = 0
        this.brains = 1
        this.extraBoard = ""
        this.batteries = 1
        this.firmware = "1.2.0"
        this.plateCount = 2
        this.plateSides = "FRONT+BACK"
        this.plateColor = InspColor.Red
        this.plateText = "WHITE"
        this.plateHT = 22
        this.plateWT = 42
        this.plasticThou = 0
        this.printed3D = false
        this.speaker = false
        this.betaPart = false
        this.pneumatics = false
        this.gauge = false
        this.powerOk = true
    }
}

function inspDesignCount(): number {
    return 6
}

function inspDesignName(id: number): string {
    if (id == 0) return "Tank Stacker"
    if (id == 1) return "X-Drive Bot"
    if (id == 2) return "Tall Lift"
    if (id == 3) return "Compact Clamp"
    if (id == 4) return "Pneumatic Claw"
    return "Six-Wheel Pusher"
}

function inspSetMotors(r: InspRobot, d11: number, d55: number, o11: number, o55: number): void {
    r.drive11 = d11
    r.drive55 = d55
    r.other11 = o11
    r.other55 = o55
}

// A robot that follows every rule
function inspMakeLegal(rng: InspRng, designId: number): InspRobot {
    const r = new InspRobot()
    r.designId = designId
    r.design = inspDesignName(designId)
    r.team = "" + rng.range(100, 99999) + "ABCDEFGHJKMNPRSXYZ".charAt(rng.range(0, 17))
    r.alliance = rng.chance(50) ? InspColor.Red : InspColor.Blue
    r.lengthT = rng.range(150, 180)
    r.widthT = rng.range(150, 180)
    r.heightT = rng.range(130, 180)

    if (designId == 0) inspSetMotors(r, 4, 0, 2, 2)        // 44W drive, 77W total
    else if (designId == 1) inspSetMotors(r, 4, 0, 3, 0)   // 44W drive, 77W total
    else if (designId == 2) inspSetMotors(r, 5, 0, 3, 0)   // 55W drive, 88W total (edge case!)
    else if (designId == 3) inspSetMotors(r, 2, 4, 0, 2)   // 44W drive, 55W total
    else if (designId == 4) inspSetMotors(r, 4, 0, 2, 0)   // 44W drive, 66W total
    else inspSetMotors(r, 0, 6, 4, 0)                      // 33W drive, 77W total

    if (designId == 2) r.heightT = rng.range(165, 180)     // lifts are tall
    if (designId == 3) r.heightT = rng.range(110, 140)     // clamps are short
    r.pneumatics = designId == 4 || (designId == 1 && rng.chance(40))
    r.gauge = r.pneumatics

    const fw = ["1.1.5", "1.2.0", "1.2.1", "1.3.0"]
    r.firmware = fw[rng.range(0, 3)]
    r.plateSides = rng.chance(50) ? "FRONT+BACK" : "LEFT+RIGHT"
    r.plateColor = r.alliance
    r.plateHT = rng.range(20, 25)
    r.plateWT = rng.range(40, 45)
    r.plasticThou = rng.chance(60) ? rng.range(30, 70) : 0
    return r
}

// Break exactly one rule (rule numbers come from InspRule in rules.ts)
function inspBreak(r: InspRobot, rule: number, rng: InspRng): void {
    const v = rng.range(0, 2)
    if (rule == InspRule.Size) {
        const big = rng.range(183, 196)
        if (v == 0) r.lengthT = big
        else if (v == 1) r.widthT = big
        else r.heightT = big
    } else if (rule == InspRule.Plates) {
        const w = rng.range(0, 4)
        if (w == 0) { r.plateCount = 1; r.plateSides = "FRONT" }
        else if (w == 1) r.plateColor = r.alliance == InspColor.Red ? InspColor.Blue : InspColor.Red
        else if (w == 2) r.plateSides = "FRONT+LEFT"
        else if (w == 3) r.plateText = "YELLOW"
        else r.plateHT = rng.range(28, 32)
    } else if (rule == InspRule.Brain) {
        if (v == 0) r.brains = 2
        else if (v == 1) r.extraBoard = "ARDUINO"
        else r.extraBoard = "RASPBERRY PI"
    } else if (rule == InspRule.Power) {
        r.powerOk = false
    } else if (rule == InspRule.Firmware) {
        const bad = ["1.1.4", "1.1.3", "1.2.0b", "1.1.5b"]
        r.firmware = bad[rng.range(0, 3)]
    } else if (rule == InspRule.MotorTotal) {
        if (v == 0) inspSetMotors(r, 4, 0, 4, 2)          // 44 drive, 99 total
        else if (v == 1) inspSetMotors(r, 5, 0, 3, 1)     // 55 drive, 93.5 total
        else inspSetMotors(r, 2, 4, 6, 0)                 // 44 drive, 110 total
    } else if (rule == InspRule.MotorDrive) {
        if (v == 0) inspSetMotors(r, 6, 0, 2, 0)          // 66 drive, 88 total
        else if (v == 1) inspSetMotors(r, 5, 2, 1, 2)     // 66 drive, 88 total
        else inspSetMotors(r, 4, 4, 0, 0)                 // 66 drive, 66 total
    } else if (rule == InspRule.Battery) {
        r.batteries = 2
    } else if (rule == InspRule.Prohibited) {
        if (v == 0) r.printed3D = true
        else if (v == 1) r.speaker = true
        else r.betaPart = true
    } else if (rule == InspRule.Plastic) {
        const thick = [79, 85, 100]
        r.plasticThou = thick[v]
    } else if (rule == InspRule.Gauge) {
        r.pneumatics = true
        r.gauge = false
    }
}

// One event: `count` robots, 2 legal, the rest break different rules
function inspMakeEvent(seed: number, count: number): InspRobot[] {
    const rng = new InspRng(seed)
    const rules: number[] = []
    for (let i = 0; i < inspRuleCount(); i++) rules.push(i)
    // shuffle rules
    for (let i = rules.length - 1; i > 0; i--) {
        const j = rng.range(0, i)
        const t = rules[i]
        rules[i] = rules[j]
        rules[j] = t
    }
    const plan: number[] = []   // -1 = legal robot
    plan.push(-1)
    plan.push(-1)
    for (let i = 0; plan.length < count; i++) plan.push(rules[i % rules.length])
    for (let i = plan.length - 1; i > 0; i--) {
        const j = rng.range(0, i)
        const t = plan[i]
        plan[i] = plan[j]
        plan[j] = t
    }
    const out: InspRobot[] = []
    for (let i = 0; i < count; i++) {
        const r = inspMakeLegal(rng, rng.range(0, inspDesignCount() - 1))
        // no repeated team numbers in one event
        let dup = true
        while (dup) {
            dup = false
            for (let k = 0; k < out.length; k++) {
                if (out[k].team == r.team) dup = true
            }
            if (dup) r.team = "" + rng.range(100, 99999) + "ABCDEFGHJKMNPRSXYZ".charAt(rng.range(0, 17))
        }
        if (plan[i] >= 0) inspBreak(r, plan[i], rng)
        out.push(r)
    }
    return out
}// Add your code here
