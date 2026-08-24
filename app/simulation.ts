export const TOTAL_COMBINATIONS = 8_145_060;
export const TICKETS_PER_WEEK = 100;
export const TICKET_PRICE = 1_000;

export type SimulationResult = {
  winningWeek: number;
  winningGame: number;
  winningNumbers: number[];
  totalTickets: number;
  totalCost: number;
};

export type RandomInt = (max: number) => number;

export function secureUnit() {
  const values = new Uint32Array(2);
  crypto.getRandomValues(values);
  const high = values[0] & 0x001fffff;
  return (high * 0x100000000 + values[1] + 1) / (0x20000000000000 + 1);
}

export function secureRandomInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const value = new Uint32Array(1);
  do {
    crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return value[0] % max;
}

export function generateNumbers(randomInt: RandomInt = secureRandomInt) {
  const pool = Array.from({ length: 45 }, (_, index) => index + 1);
  for (let index = 0; index < 6; index += 1) {
    const swapIndex = index + randomInt(45 - index);
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }
  return pool.slice(0, 6).sort((a, b) => a - b);
}

export function toggleSelection(current: number[], number: number) {
  if (current.includes(number)) return current.filter((item) => item !== number);
  if (current.length === 6 || number < 1 || number > 45) return current;
  return [...current, number].sort((a, b) => a - b);
}

function combinationKey(numbers: number[]) {
  return [...numbers].sort((a, b) => a - b).join('-');
}

export function simulateLottery(
  selected: number[],
  unitRandom: () => number = secureUnit,
  randomInt: RandomInt = secureRandomInt,
): SimulationResult {
  if (selected.length !== 6 || new Set(selected).size !== 6) {
    throw new Error('서로 다른 번호 6개가 필요합니다.');
  }

  const perTicketProbability = 1 / TOTAL_COMBINATIONS;
  const firstWinningTrial =
    Math.floor(
      Math.log1p(-unitRandom()) / Math.log1p(-perTicketProbability),
    ) + 1;
  const winningWeek = Math.ceil(firstWinningTrial / TICKETS_PER_WEEK);
  const winningGame = ((firstWinningTrial - 1) % TICKETS_PER_WEEK) + 1;

  let winningNumbers = [...selected].sort((a, b) => a - b);
  if (winningGame !== 1) {
    const selectedKey = combinationKey(selected);
    do {
      winningNumbers = generateNumbers(randomInt);
    } while (combinationKey(winningNumbers) === selectedKey);
  }

  return {
    winningWeek,
    winningGame,
    winningNumbers,
    totalTickets: winningWeek * TICKETS_PER_WEEK,
    totalCost: winningWeek * TICKETS_PER_WEEK * TICKET_PRICE,
  };
}
