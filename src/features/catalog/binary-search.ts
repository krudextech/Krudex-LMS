export type SearchState = {
  /** First and last positions still possible, inclusive. */
  low: number;
  high: number;
  /** Positions checked so far, in order. */
  checked: number[];
  found: boolean;
};

export const startSearch = (length: number): SearchState => ({ low: 0, high: length - 1, checked: [], found: false });

/** One binary-search step: check the middle and drop the half that cannot hold the target (which must be in `numbers`, sorted). */
export function stepSearch(numbers: readonly number[], target: number, state: SearchState): SearchState {
  if (state.found) return state;
  const mid = Math.floor((state.low + state.high) / 2);
  const checked = [...state.checked, mid];
  if (numbers[mid] === target) return { low: mid, high: mid, checked, found: true };
  return numbers[mid] < target ? { ...state, low: mid + 1, checked } : { ...state, high: mid - 1, checked };
}
