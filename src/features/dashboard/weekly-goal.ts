/** Two laps of the weekly-goal bar: the first fills to the goal, the second shows minutes beyond it (capped at double). */
export function weeklyGoalView(minutes: number, goalMin: number) {
  const passed = minutes >= goalMin;
  return {
    firstLap: Math.min(1, minutes / goalMin),
    secondLap: passed ? Math.min(1, (minutes - goalMin) / goalMin) : 0,
    passed,
  };
}
