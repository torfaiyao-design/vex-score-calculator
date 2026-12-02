// =============================================================
// guidebook.ts  -  The Inspector Guide Book the player receives
// Each page: first line = title, then up to 9 lines of text.
// Max 24 characters per line (fits inside the book border).
// =============================================================

namespace InspGuide {
    export function pageCount(): number {
        return 12
    }

    export function page(i: number): string[] {
        if (i == 0) return ["INSPECTOR GUIDE BOOK", "", "V5RC Override 2026-27",
            "Robot Inspection", "", "You are the inspector.", "Every robot must pass",
            "before it can play.", "", "Use </> to turn pages."]
        if (i == 1) return ["HOW TO INSPECT", "1 Use every tool on", "  the robot.",
            "2 Compare each reading", "  with the rules here.", "3 Choose VERDICT.",
            "4 PASS a legal robot,", "  or FAIL it and pick", "  the rule it breaks.", "Check all 6 tools!"]
        if (i == 2) return ["YOUR TOOLS", "SIZE   sizing box 18in", "MOTOR  motor scanner",
            "BRAIN  brain screen", "PLATE  license plates", "CALIP  calipers",
            "LOOK   visual check", "GUIDE  this book", "VERDICT pass or fail", ""]
        if (i == 3) return ["R3 ROBOT SIZE", "At the start a robot", "must fit inside an",
            "18 x 18 x 18 in box.", "", "Length <= 18.0 in", "Width  <= 18.0 in",
            "Height <= 18.0 in", "", "18.0 exactly is legal."]
        if (i == 4) return ["R4 LICENSE PLATES", "Exactly 2 plates,", "on OPPOSITE sides",
            "(front+back or", "left+right).", "Color = the robot's", "alliance this match.",
            "Team number in WHITE.", "Size 2.0-2.5in tall,", "4.0-4.5in wide."]
        if (i == 5) return ["R6 BRAIN  R12 BATTERY", "Exactly ONE V5 Brain.", "No other controllers:",
            "no Arduino, no", "Raspberry Pi.", "", "Exactly ONE V5 Robot", "Battery.", "", ""]
        if (i == 6) return ["R7 POWER  R8 FIRMWARE", "Power button or battery", "cable must be easy",
            "to reach (not blocked).", "", "VEXos 1.1.5 or newer.", "Beta firmware (ends",
            "in b) is illegal.", "1.1.4  = too old", "1.2.0b = beta, illegal"]
        if (i == 7) return ["R10  R11  MOTORS", "11W motor  = 11 watts", "5.5W motor = 5.5 watts",
            "ALL motors   <= 88W", "DRIVE motors <= 55W", "", "Example: drive 4x11W",
            " = 44W  (ok)", "other 3x11W + 2x5.5W", " total 44+33+11=88 ok"]
        if (i == 8) return ["R18 PROHIBITED ITEMS", "Not allowed on a robot:", "- 3D-printed parts",
            "- speakers / sound", "- beta parts (light", "  gray, pre-release)", "- parts that could",
            "  damage the field", "  or other robots", ""]
        if (i == 9) return ["R24 PLASTIC + GAUGE", "Custom plastic must be", "0.070 in thick or",
            "less (about 1.78mm).", "2mm plastic = illegal.", "", "A robot with pneumatics",
            "MUST have a VEX", "Pressure Gauge.", ""]
        if (i == 10) return ["VERDICT + SCORE", "Correct verdict  +100", "Speed bonus  up to +30",
            "Right FAIL but wrong", "  rule = +40", "Wrong verdict = 0", "",
            "8 robots per event.", "8/8 = HEAD INSPECTOR", ""]
        return ["NOTE", "This book simplifies", "the official manual.", "At a real event the",
            "latest Game Manual and", "official Q&A decide.", "", "Good luck, inspector!", "", ""]
    }
}
