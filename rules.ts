// =============================================================
// rules.ts  -  The official inspection rules (the "answer key")
// Based on the VEX V5RC Override Game Manual robot rules.
// inspCheck() decides what is REALLY wrong with a robot.
// =============================================================

enum InspRule {
    Size = 0,        // R3
    Plates = 1,      // R4
    Brain = 2,       // R6
    Power = 3,       // R7
    Firmware = 4,    // R8
    MotorTotal = 5,  // R10
    MotorDrive = 6,  // R11
    Battery = 7,     // R12
    Prohibited = 8,  // R18
    Plastic = 9,     // R24
    Gauge = 10       // Pressure Gauge required with pneumatics
}

enum InspGrade {
    Correct = 0,     // right verdict (and right rule)
    Partial = 1,     // failed a bad robot, but picked the wrong rule
    Wrong = 2
}

function inspRuleCount(): number {
    return 11
}

function inspRuleName(r: number): string {
    if (r == InspRule.Size) return "R3 Size 18in"
    if (r == InspRule.Plates) return "R4 License plates"
    if (r == InspRule.Brain) return "R6 One V5 Brain"
    if (r == InspRule.Power) return "R7 Power access"
    if (r == InspRule.Firmware) return "R8 Firmware"
    if (r == InspRule.MotorTotal) return "R10 Motors 88W"
    if (r == InspRule.MotorDrive) return "R11 Drive 55W"
    if (r == InspRule.Battery) return "R12 One battery"
    if (r == InspRule.Prohibited) return "R18 Prohibited item"
    if (r == InspRule.Plastic) return "R24 Plastic .070in"
    return "Pressure gauge"
}

class InspFinding {
    rule: number
    detail: string
    constructor(rule: number, detail: string) {
        this.rule = rule
        this.detail = detail
    }
}

// 175 -> "17.5"
function inspTenths(v: number): string {
    return Math.idiv(v, 10) + "." + (v % 10)
}

// 65 -> "0.065"
function inspThou(v: number): string {
    let s = "" + v
    while (s.length < 3) s = "0" + s
    return "0." + s
}

// motor power in tenths of a watt
function inspWatts(n11: number, n55: number): number {
    return n11 * 110 + n55 * 55
}

// VEXos must be 1.1.5 or newer, and never beta (ending in "b")
function inspFirmwareOk(v: string): boolean {
    if (v.length == 0) return false
    if (v.charAt(v.length - 1) == "b") return false
    const parts = [0, 0, 0]
    let p = 0
    for (let i = 0; i < v.length; i++) {
        const c = v.charAt(i)
        if (c == ".") {
            p++
            if (p > 2) return false
        } else {
            const d = "0123456789".indexOf(c)
            if (d < 0) return false
            parts[p] = parts[p] * 10 + d
        }
    }
    if (parts[0] != 1) return parts[0] > 1
    if (parts[1] != 1) return parts[1] > 1
    return parts[2] >= 5
}

function inspPlatesProblem(r: InspRobot): string {
    if (r.plateCount != 2) return "Found " + r.plateCount + " plate(s), need 2"
    if (r.plateSides != "FRONT+BACK" && r.plateSides != "LEFT+RIGHT") return "Plates not opposite sides"
    if (r.plateColor != r.alliance)
        return inspColorName(r.plateColor) + " plates, robot is " + inspColorName(r.alliance)
    if (r.plateText != "WHITE") return "Team number not white"
    if (r.plateHT < 20 || r.plateHT > 25 || r.plateWT < 40 || r.plateWT > 45)
        return "Plate " + inspTenths(r.plateHT) + "x" + inspTenths(r.plateWT) + "in wrong size"
    return ""
}

// Everything that is wrong with this robot (empty list = legal)
function inspCheck(r: InspRobot): InspFinding[] {
    const f: InspFinding[] = []
    if (r.lengthT > 180) f.push(new InspFinding(InspRule.Size, "Length " + inspTenths(r.lengthT) + "in > 18.0"))
    else if (r.widthT > 180) f.push(new InspFinding(InspRule.Size, "Width " + inspTenths(r.widthT) + "in > 18.0"))
    else if (r.heightT > 180) f.push(new InspFinding(InspRule.Size, "Height " + inspTenths(r.heightT) + "in > 18.0"))

    const plate = inspPlatesProblem(r)
    if (plate.length > 0) f.push(new InspFinding(InspRule.Plates, plate))

    if (r.brains != 1) f.push(new InspFinding(InspRule.Brain, r.brains + " V5 Brains found"))
    else if (r.extraBoard.length > 0) f.push(new InspFinding(InspRule.Brain, "Extra board: " + r.extraBoard))

    if (!r.powerOk) f.push(new InspFinding(InspRule.Power, "Power button blocked"))

    if (!inspFirmwareOk(r.firmware)) f.push(new InspFinding(InspRule.Firmware, "VEXos " + r.firmware + " not legal"))

    const total = inspWatts(r.drive11 + r.other11, r.drive55 + r.other55)
    if (total > 880) f.push(new InspFinding(InspRule.MotorTotal, "Total " + inspTenths(total) + "W > 88W"))

    const drive = inspWatts(r.drive11, r.drive55)
    if (drive > 550) f.push(new InspFinding(InspRule.MotorDrive, "Drive " + inspTenths(drive) + "W > 55W"))

    if (r.batteries != 1) f.push(new InspFinding(InspRule.Battery, r.batteries + " batteries found"))

    if (r.printed3D) f.push(new InspFinding(InspRule.Prohibited, "3D-printed part"))
    else if (r.speaker) f.push(new InspFinding(InspRule.Prohibited, "Speaker makes sound"))
    else if (r.betaPart) f.push(new InspFinding(InspRule.Prohibited, "Beta (light-gray) part"))

    if (r.plasticThou > 70) f.push(new InspFinding(InspRule.Plastic, "Plastic " + inspThou(r.plasticThou) + " > 0.070"))

    if (r.pneumatics && !r.gauge) f.push(new InspFinding(InspRule.Gauge, "Pneumatics, no gauge"))
    return f
}

// verdict: -1 = PASS, otherwise the rule number the player cited
function inspGrade(r: InspRobot, verdict: number): InspGrade {
    const f = inspCheck(r)
    if (verdict < 0) return f.length == 0 ? InspGrade.Correct : InspGrade.Wrong
    if (f.length == 0) return InspGrade.Wrong
    for (let i = 0; i < f.length; i++) {
        if (f[i].rule == verdict) return InspGrade.Correct
    }
    return InspGrade.Partial
}

// ---------- v2: the checklist board ----------
// Every rule gets a mark: blank, OK or FAIL.
enum InspMark {
    Blank = 0,
    Ok = 1,
    Fail = 2
}

// short code for result messages
function inspRuleCode(r: number): string {
    const codes = ["R3", "R4", "R6", "R7", "R8", "R10", "R11", "R12", "R18", "R24", "Gauge"]
    return codes[r]
}

// true for each rule this robot really breaks
function inspBrokenFlags(r: InspRobot): boolean[] {
    const out: boolean[] = []
    for (let i = 0; i < inspRuleCount(); i++) out.push(false)
    const f = inspCheck(r)
    for (let i = 0; i < f.length; i++) out[f[i].rule] = true
    return out
}

// The rules the player marked wrong (a blank line is wrong too)
function inspBoardMistakes(r: InspRobot, marks: number[]): number[] {
    const broken = inspBrokenFlags(r)
    const out: number[] = []
    for (let i = 0; i < inspRuleCount(); i++) {
        const want = broken[i] ? InspMark.Fail : InspMark.Ok
        if (i >= marks.length || marks[i] != want) out.push(i)
    }
    return out
}