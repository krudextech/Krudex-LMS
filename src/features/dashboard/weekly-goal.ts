/** How full the weekly-goal bar is (0 to 1) and whether the goal is met; a met goal shows a full bar. */
export function weeklyGoalView(minutes: number, goalMin: number) {
  return { fill: Math.min(1, minutes / goalMin), passed: minutes >= goalMin };
}
