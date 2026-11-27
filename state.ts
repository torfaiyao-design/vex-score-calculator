// =============================================================
// state.ts  -  Data model for the VEX V5RC Override Score Calculator
// Holds every value the user enters. No scoring math lives here.
// =============================================================

// Color of a Toggle, a Quadrant, or a yellow-Pin owner
enum OvSide {
    Neutral = 0,
    Red = 1,
    Blue = 2
}

// Head-to-Head Match or Robot Skills Match
enum OvMode {
    Match = 0,
    Skills = 1
}

// Who won the Autonomous Period (Match mode only)
enum OvAuton {
    None = 0,
    Red = 1,
    Blue = 2,
    Tie = 3
}

// One scoring area of the field: a Quadrant or the Midfield.
// Pin counts are entered by pin TYPE. A pin with one half hidden
// inside a Cup is entered with the "half only" counts.
class OvZone {
    name: string
    color: OvSide        // Quadrant color (Neutral for the Midfield)
    isMidfield: boolean
    toggle: OvSide       // Toggle setting (Quadrants only)
    ry: number           // red/yellow pins, both halves visible
    by: number           // blue/yellow pins, both halves visible
    yy: number           // yellow/yellow pins, both halves visible
    rb: number           // red/blue pins, both halves visible
    rh: number           // pins with ONLY a red half visible
    bh: number           // pins with ONLY a blue half visible
    yh: number           // pins with ONLY a yellow half visible

    constructor(name: string, color: OvSide, isMidfield: boolean) {
        this.name = name
        this.color = color
        this.isMidfield = isMidfield
        this.toggle = OvSide.Neutral
        this.ry = 0
        this.by = 0
        this.yy = 0
        this.rb = 0
        this.rh = 0
        this.bh = 0
        this.yh = 0
    }

    clear(): void {
        this.toggle = OvSide.Neutral
        this.ry = 0
        this.by = 0
        this.yy = 0
        this.rb = 0
        this.rh = 0
        this.bh = 0
        this.yh = 0
    }

    // Visible (Scored) halves of each color
    redHalves(): number {
        return this.ry + this.rb + this.rh
    }

    blueHalves(): number {
        return this.by + this.rb + this.bh
    }

    yellowHalves(): number {
        return this.ry + this.by + 2 * this.yy + this.yh
    }

    pinCount(): number {
        return this.ry + this.by + this.yy + this.rb + this.rh + this.bh + this.yh
    }
}

class OvState {
    mode: OvMode
    zones: OvZone[]
    auton: OvAuton
    redRobotsMid: number     // Match: red Robots in the Midfield (0-2)
    blueRobotsMid: number    // Match: blue Robots in the Midfield (0-2)
    skillsRobotMid: number   // Skills: 1 if the Robot ends in the Midfield

    constructor() {
        this.mode = OvMode.Match
        this.zones = [
            new OvZone("RED QUADRANT 1", OvSide.Red, false),
            new OvZone("RED QUADRANT 2", OvSide.Red, false),
            new OvZone("BLUE QUADRANT 1", OvSide.Blue, false),
            new OvZone("BLUE QUADRANT 2", OvSide.Blue, false),
            new OvZone("MIDFIELD", OvSide.Neutral, true)
        ]
        this.auton = OvAuton.None
        this.redRobotsMid = 0
        this.blueRobotsMid = 0
        this.skillsRobotMid = 0
    }

    // Clears all entered values but keeps the current mode
    reset(): void {
        for (let i = 0; i < this.zones.length; i++) {
            this.zones[i].clear()
        }
        this.auton = OvAuton.None
        this.redRobotsMid = 0
        this.blueRobotsMid = 0
        this.skillsRobotMid = 0
    }
}

function ovSideName(s: OvSide): string {
    if (s == OvSide.Red) return "RED"
    if (s == OvSide.Blue) return "BLUE"
    return "NEUTRAL"
}

function ovAutonName(a: OvAuton): string {
    if (a == OvAuton.Red) return "RED"
    if (a == OvAuton.Blue) return "BLUE"
    if (a == OvAuton.Tie) return "TIE"
    return "NONE"
}