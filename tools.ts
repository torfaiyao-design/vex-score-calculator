// =============================================================
// tools.ts  -  The inspector's tools and what they show
// v2: a tool is DRAGGED onto one part of the robot. Each tool
// only works on the right part, and some tools (motor scanner,
// visual check) show different things on different parts.
// Tools only REPORT readings. The player must compare them
// with the guide book and fill in the checklist board.
// Each reading: max 4 lines, max 25 characters per line.
// =============================================================

enum InspTool {
    Size = 0,
    Motors = 1,
    Brain = 2,
    Plates = 3,
    Calipers = 4,
    Look = 5,
    Guide = 6,
    Verdict = 7      // v2: opens the checklist board
}

function inspToolCount(): number {
    return 8
}

// how many tools actually measure something (not Guide/Checklist)
function inspMeasureToolCount(): number {
    return 6
}

function inspToolName(t: number): string {
    if (t == InspTool.Size) return "SIZING BOX"
    if (t == InspTool.Motors) return "MOTOR SCANNER"
    if (t == InspTool.Brain) return "BRAIN SCREEN"
    if (t == InspTool.Plates) return "PLATE CHECK"
    if (t == InspTool.Calipers) return "CALIPERS"
    if (t == InspTool.Look) return "VISUAL CHECK"
    if (t == InspTool.Guide) return "GUIDE BOOK"
    return "CHECKLIST"
}

// short name for the hint bar
function inspToolShort(t: number): string {
    if (t == InspTool.Size) return "SIZE BOX"
    if (t == InspTool.Motors) return "MOTORS"
    if (t == InspTool.Brain) return "BRAIN SCR"
    if (t == InspTool.Plates) return "PLATES"
    if (t == InspTool.Calipers) return "CALIPERS"
    if (t == InspTool.Look) return "LOOK"
    if (t == InspTool.Guide) return "GUIDE"
    return "CHECKLIST"
}

function inspToolHint(t: number): string {
    if (t == InspTool.Size) return "Sizing box: aim anywhere"
    if (t == InspTool.Motors) return "Motors: drive AND lift"
    if (t == InspTool.Brain) return "Brain screen: on brain"
    if (t == InspTool.Plates) return "Plate check: on a plate"
    if (t == InspTool.Calipers) return "Calipers: on the intake"
    if (t == InspTool.Look) return "Look: check every part"
    if (t == InspTool.Guide) return "Guide: open the rule book"
    return "Checklist: mark the rules"
}

// where this tool must be used (for the "wrong spot" message)
function inspToolTarget(t: number): string {
    if (t == InspTool.Motors) return "DRIVE or LIFT"
    if (t == InspTool.Brain) return "the BRAIN"
    if (t == InspTool.Plates) return "a PLATE"
    if (t == InspTool.Calipers) return "the INTAKE"
    return "the robot"
}

// does this tool give a reading on this part?
function inspToolWorksOn(t: number, part: number): boolean {
    if (part < 0) return false
    if (t == InspTool.Size || t == InspTool.Look) return true
    if (t == InspTool.Motors) return part == InspPart.Drive || part == InspPart.Lift || part == InspPart.Intake
    if (t == InspTool.Brain) return part == InspPart.Brain
    if (t == InspTool.Plates) return part == InspPart.Plate
    if (t == InspTool.Calipers) return part == InspPart.Intake
    return false
}

// What the visual check sees on each part
function inspLookAt(part: number, r: InspRobot): string[] {
    const out: string[] = []
    if (part == InspPart.Brain) {
        out.push(r.powerOk ? "Power button: reachable" : "Power button: BLOCKED")
    } else if (part == InspPart.Air) {
        out.push("Pneumatic cylinder")
        out.push("Pressure gauge: " + (r.gauge ? "YES" : "NO"))
    } else if (part == InspPart.Extra) {
        out.push(r.extraBoard == "ARDUINO" ? "Arduino board zip-tied" : "Raspberry Pi on frame")
    } else if (part == InspPart.Speaker) {
        out.push("Small speaker module")
    } else if (part == InspPart.Intake) {
        out.push(r.printed3D ? "Orange 3D-printed mount" : "Standard VEX parts")
    } else if (part == InspPart.Lift || part == InspPart.Drive) {
        out.push(r.betaPart ? "Light-gray BETA motor" : "Standard VEX motors")
    } else if (part == InspPart.Battery) {
        out.push("V5 batteries: " + r.batteries)
    } else {
        out.push("Plate mounted on frame")
    }
    return out
}

// The reading you get from using tool t on part (-1 = nothing)
function inspToolUse(t: number, part: number, r: InspRobot): string[] {
    const out: string[] = []
    out.push(inspToolName(t))
    if (part < 0) {
        out.push("Nothing here.")
        out.push("Aim the arrow at the")
        out.push("robot.")
        return out
    }
    if (!inspToolWorksOn(t, part)) {
        out.push("Wrong spot for this tool")
        out.push("Use it on: " + inspToolTarget(t))
        return out
    }
    if (t == InspTool.Size) {
        out.push("Length " + inspTenths(r.lengthT) + " in")
        out.push("Width  " + inspTenths(r.widthT) + " in")
        out.push("Height " + inspTenths(r.heightT) + " in")
    } else if (t == InspTool.Motors) {
        if (part == InspPart.Drive) {
            out.push("Drivetrain motors:")
            out.push(r.drive11 + "x 11W  " + r.drive55 + "x 5.5W")
        } else {
            out.push("Lift & intake motors:")
            out.push(r.other11 + "x 11W  " + r.other55 + "x 5.5W")
        }
        out.push("(do the math yourself)")
    } else if (t == InspTool.Brain) {
        out.push("VEXos version " + r.firmware)
        out.push("V5 Brains: " + r.brains)
        out.push("V5 Batteries: " + r.batteries)
    } else if (t == InspTool.Plates) {
        out.push("Plates: " + r.plateCount + "  " + r.plateSides)
        out.push(inspColorName(r.plateColor) + " plate, " + r.plateText + " text")
        out.push("Size " + inspTenths(r.plateHT) + " x " + inspTenths(r.plateWT) + " in")
    } else if (t == InspTool.Calipers) {
        if (r.plasticThou == 0) out.push("No custom plastic")
        else out.push("Plastic: " + inspThou(r.plasticThou) + " in")
        out.push("(" + r.design + ")")
    } else {
        const seen = inspLookAt(part, r)
        for (let i = 0; i < seen.length; i++) out.push(seen[i])
    }
    return out
}

// ---------- clues ----------
// Each useful reading is a "clue". Using the same tool on the
// same kind of part twice does not count twice.
// -1 = this reading is not a clue.
function inspClueKey(t: number, part: number): number {
    if (!inspToolWorksOn(t, part)) return -1
    if (t == InspTool.Size) return 0
    if (t == InspTool.Motors) return part == InspPart.Drive ? 1 : 2
    if (t == InspTool.Brain) return 3
    if (t == InspTool.Plates) return 4
    if (t == InspTool.Calipers) return 5
    if (t == InspTool.Look) {
        if (part == InspPart.Brain) return 6
        if (part == InspPart.Intake) return 7
        if (part == InspPart.Lift || part == InspPart.Drive) return 8
        if (part == InspPart.Air) return 9
        if (part == InspPart.Extra) return 10
        if (part == InspPart.Speaker) return 11
    }
    return -1
}

// All the clues a careful inspector should find on this robot
function inspCluesNeeded(r: InspRobot): number[] {
    const k: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    if (r.pneumatics) k.push(9)
    if (r.extraBoard.length > 0) k.push(10)
    if (r.speaker) k.push(11)
    return k
}