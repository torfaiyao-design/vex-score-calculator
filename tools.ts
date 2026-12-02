// =============================================================
// tools.ts  -  The inspector's tools and what they show
// Tools only REPORT readings. The player must compare them
// with the guide book to decide if the robot is legal.
// Each reading: max 4 lines, max 26 characters per line.
// =============================================================

enum InspTool {
    Size = 0,
    Motors = 1,
    Brain = 2,
    Plates = 3,
    Calipers = 4,
    Look = 5,
    Guide = 6,
    Verdict = 7
}

function inspToolCount(): number {
    return 8
}

// how many tools actually measure something (not Guide/Verdict)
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
    return "VERDICT"
}

function inspToolHint(t: number): string {
    if (t == InspTool.Size) return "Size: measure L x W x H"
    if (t == InspTool.Motors) return "Motors: count the motors"
    if (t == InspTool.Brain) return "Brain: firmware & parts"
    if (t == InspTool.Plates) return "Plates: license plates"
    if (t == InspTool.Calipers) return "Calipers: plastic thick"
    if (t == InspTool.Look) return "Look: hunt illegal parts"
    if (t == InspTool.Guide) return "Guide: open the rule book"
    return "Verdict: PASS or FAIL"
}

function inspToolRead(t: number, r: InspRobot): string[] {
    const out: string[] = []
    out.push(inspToolName(t))
    if (t == InspTool.Size) {
        out.push("Length " + inspTenths(r.lengthT) + " in")
        out.push("Width  " + inspTenths(r.widthT) + " in")
        out.push("Height " + inspTenths(r.heightT) + " in")
    } else if (t == InspTool.Motors) {
        out.push("Drive: " + r.drive11 + "x 11W  " + r.drive55 + "x 5.5W")
        out.push("Other: " + r.other11 + "x 11W  " + r.other55 + "x 5.5W")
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
    } else if (t == InspTool.Look) {
        out.push(r.powerOk ? "Power button: reachable" : "Power button: BLOCKED")
        if (r.pneumatics) out.push("Pneumatics, gauge: " + (r.gauge ? "YES" : "NO"))
        let odd = ""
        if (r.extraBoard == "ARDUINO") odd = "Arduino board zip-tied"
        else if (r.extraBoard.length > 0) odd = "Raspberry Pi on frame"
        else if (r.printed3D) odd = "Orange 3D-printed mount"
        else if (r.speaker) odd = "Small speaker module"
        else if (r.betaPart) odd = "Light-gray BETA motor"
        out.push(odd.length > 0 ? odd : "Nothing else unusual")
    }
    return out
}
