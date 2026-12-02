// =============================================================
// main.ts  -  ROBOT INSPECTOR: a VEX V5RC Override serious game
//
// Files:
//   robots.ts     robot data + random robot generator
//   rules.ts      the inspection rules (answer key)
//   tools.ts      the inspector's tools and their readings
//   guidebook.ts  the Inspector Guide Book pages
//   venue.ts      competition hall, robots, icons, sounds
//   game.ts       screens, controls, scoring
//   selftest.ts   tests the rules & robots   (SELF TEST on title)
//   gametest.ts   tests the gameplay itself  (SELF TEST on title)
//   main.ts       this file: starts the game
//
// Controls:  Left/Right = pick a tool / turn guide pages
//            Up/Down    = menus and lists
//            A          = use tool / choose
//            B          = open guide book / back
// =============================================================

InspGame.init()

controller.up.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onUp())
controller.down.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onDown())
controller.left.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onLeft())
controller.right.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onRight())
controller.A.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onA())
controller.B.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onB())