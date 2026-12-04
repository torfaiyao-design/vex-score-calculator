// =============================================================
// main.ts  -  ROBOT INSPECTOR 2: a VEX V5RC Override serious game
//
// Files:
//   robots.ts     robot data + random robot generator
//   rules.ts      the inspection rules (answer key) + checklist grading
//   tools.ts      the inspector's tools and what they read on each part
//   guidebook.ts  the Inspector Guide Book pages
//   venue.ts      hall, inspection table, robot parts, icons, sounds
//   game.ts       screens, the hand, the checklist board, scoring
//   selftest.ts   tests the rules & robots   (SELF TEST on title)
//   gametest.ts   tests the gameplay itself  (SELF TEST on title)
//   main.ts       this file: starts the game
//
// Controls (inspecting):
//   Arrows = move your hand (hold to go faster)
//   A      = pick a tool from the toolbar, or use the tool in
//            your hand on the robot part under the arrow
//   B      = open the checklist board
// Controls (checklist board):
//   Up/Down = choose a rule   A = OK / FAIL / blank
//   Left = OK   Right = FAIL  B = back to the robot
//   Last line SIGN & SUBMIT sends the checklist
// =============================================================

InspGame.init()

controller.up.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onUp())
controller.down.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onDown())
controller.left.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onLeft())
controller.right.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onRight())
controller.A.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onA())
controller.B.onEvent(ControllerButtonEvent.Pressed, () => InspGame.onB())