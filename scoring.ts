// =============================================================
// scoring.ts  -  Override scoring rules (pure math, no graphics)
// Source: VEX V5RC Override Game Manual, rules SC3-SC7 and RSC3.
// If a manual update changes point values, edit OvPoints only.
// =============================================================

enum OvPoints {
    AllianceHalf = 5,    // each visible red / blue Pin half
    YellowHalf = 10,     // each visible yellow half of an Owned Pin
    MidfieldRobot = 8,   // each Robot in the Midfield at the end
    AutonBonus = 12,     // Autonomous Bonus winner
    AutonTie = 6         // each Alliance on an Autonomous tie
}

// Real number of each Pin type on the field (63 total)
enum OvLimit {
    RedYellow = 20,
    BlueYellow = 20,
    YellowYellow = 19,
    RedBlue = 4,
    AllPins = 63,
    RobotsPerAlliance = 2
}

class OvResult {
    // ---- Match mode ----
    redPinPts: number
    redYellowPts: number
    redMidPts: number
    redAutonPts: number
    bluePinPts: number
    blueYellowPts: number
    blueMidPts: number
    blueAutonPts: number
    // ---- Skills mode ----
    skillPinPts: number
    skillYellowPts: number
    skillMidPts: number
    // ---- Both ----
    redHalves: number
    blueHalves: number
    yellowHalves: number
    unscoredHalves: number   // halves entered that earn no points
    owners: OvSide[]         // yellow owner for each zone
    warnings: string[]

    constructor() {
        this.redPinPts = 0
        this.redYellowPts = 0
        this.redMidPts = 0
        this.redAutonPts = 0
        this.bluePinPts = 0
        this.blueYellowPts = 0
        this.blueMidPts = 0
        this.blueAutonPts = 0
        this.skillPinPts = 0
        this.skillYellowPts = 0
        this.skillMidPts = 0
        this.redHalves = 0
        this.blueHalves = 0
        this.yellowHalves = 0
        this.unscoredHalves = 0
        this.owners = []
        this.warnings = []
    }

    redTotal(): number {
        return this.redPinPts + this.redYellowPts + this.redMidPts + this.redAutonPts
    }

    blueTotal(): number {
        return this.bluePinPts + this.blueYellowPts + this.blueMidPts + this.blueAutonPts
    }

    skillsTotal(): number {
        return this.skillPinPts + this.skillYellowPts + this.skillMidPts
    }
}

// Who owns the yellow halves in this zone? (SC5 / RSC3)
function ovYellowOwner(state: OvState, zone: OvZone): OvSide {
    if (state.mode == OvMode.Match) {
        if (zone.isMidfield) {
            // Alliance with MORE Robots in the Midfield owns it
            if (state.redRobotsMid > state.blueRobotsMid) return OvSide.Red
            if (state.blueRobotsMid > state.redRobotsMid) return OvSide.Blue
            return OvSide.Neutral
        }
        return zone.toggle
    }
    // Skills mode
    if (zone.isMidfield) {
        return state.skillsRobotMid > 0 ? OvSide.Red : OvSide.Neutral
    }
    // Toggle only gives Ownership when it matches the Quadrant color
    return zone.toggle == zone.color ? OvSide.Red : OvSide.Neutral
}

function ovCompute(state: OvState): OvResult {
    const r = new OvResult()
    let ry = 0
    let by = 0
    let yy = 0
    let rb = 0
    let pins = 0

    for (let i = 0; i < state.zones.length; i++) {
        const z = state.zones[i]
        const owner = ovYellowOwner(state, z)
        const red = z.redHalves()
        const blue = z.blueHalves()
        const yellow = z.yellowHalves()
        r.owners.push(owner)
        r.redHalves += red
        r.blueHalves += blue
        r.yellowHalves += yellow
        ry += z.ry
        by += z.by
        yy += z.yy
        rb += z.rb
        pins += z.pinCount()

        if (state.mode == OvMode.Match) {
            // SC3: every visible red/blue half always scores for its Alliance
            r.redPinPts += red * OvPoints.AllianceHalf
            r.bluePinPts += blue * OvPoints.AllianceHalf
            if (owner == OvSide.Red) r.redYellowPts += yellow * OvPoints.YellowHalf
            else if (owner == OvSide.Blue) r.blueYellowPts += yellow * OvPoints.YellowHalf
            else r.unscoredHalves += yellow
        } else {
            // RSC3: red only in red Quadrants or Midfield, blue likewise
            if (z.isMidfield || z.color == OvSide.Red) r.skillPinPts += red * OvPoints.AllianceHalf
            else r.unscoredHalves += red
            if (z.isMidfield || z.color == OvSide.Blue) r.skillPinPts += blue * OvPoints.AllianceHalf
            else r.unscoredHalves += blue
            if (owner != OvSide.Neutral) r.skillYellowPts += yellow * OvPoints.YellowHalf
            else r.unscoredHalves += yellow
        }
    }

    if (state.mode == OvMode.Match) {
        r.redMidPts = state.redRobotsMid * OvPoints.MidfieldRobot
        r.blueMidPts = state.blueRobotsMid * OvPoints.MidfieldRobot
        if (state.auton == OvAuton.Red) r.redAutonPts = OvPoints.AutonBonus
        else if (state.auton == OvAuton.Blue) r.blueAutonPts = OvPoints.AutonBonus
        else if (state.auton == OvAuton.Tie) {
            r.redAutonPts = OvPoints.AutonTie
            r.blueAutonPts = OvPoints.AutonTie
        }
    } else {
        r.skillMidPts = state.skillsRobotMid * OvPoints.MidfieldRobot
    }

    // Sanity checks against the real number of Pins on the field
    if (ry > OvLimit.RedYellow) r.warnings.push("Red/yel pins " + ry + "/" + OvLimit.RedYellow)
    if (by > OvLimit.BlueYellow) r.warnings.push("Blue/yel pins " + by + "/" + OvLimit.BlueYellow)
    if (yy > OvLimit.YellowYellow) r.warnings.push("Yel/yel pins " + yy + "/" + OvLimit.YellowYellow)
    if (rb > OvLimit.RedBlue) r.warnings.push("Red/blue pins " + rb + "/" + OvLimit.RedBlue)
    if (pins > OvLimit.AllPins) r.warnings.push("All pins " + pins + "/" + OvLimit.AllPins)
    return r
}