// =============================================================
// main.ts  -  VEX V5RC Override Score Calculator (MakeCode Arcade)
// Files: state.ts (data)  scoring.ts (rules)  ui.ts (buttons)
// This is the only file with top-level code.
//
// Controls:  D-pad = move between buttons
//            A     = press button (pin buttons open a number pad)
//            B     = jump to RESULT / go back
// =============================================================

const ovState = new OvState()
OvUI.init(ovState)
OvUI.openHelp()

controller.up.onEvent(ControllerButtonEvent.Pressed, () => OvUI.move(-1))
controller.down.onEvent(ControllerButtonEvent.Pressed, () => OvUI.move(1))
controller.left.onEvent(ControllerButtonEvent.Pressed, () => OvUI.side(-1))
controller.right.onEvent(ControllerButtonEvent.Pressed, () => OvUI.side(1))
controller.A.onEvent(ControllerButtonEvent.Pressed, () => OvUI.pressA())
controller.B.onEvent(ControllerButtonEvent.Pressed, () => OvUI.pressB())