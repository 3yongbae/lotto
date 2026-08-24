import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TICKET_PRICE,
  TICKETS_PER_WEEK,
  TOTAL_COMBINATIONS,
  generateNumbers,
  simulateLottery,
  toggleSelection,
} from './simulation.ts';

test('selection stays sorted, unique, and capped at six numbers', () => {
  let selected: number[] = [];
  for (const number of [9, 2, 30, 14, 45, 1, 22]) {
    selected = toggleSelection(selected, number);
  }
  assert.deepEqual(selected, [1, 2, 9, 14, 30, 45]);
  assert.deepEqual(toggleSelection(selected, 14), [1, 2, 9, 30, 45]);
});

test('generated ticket always contains six distinct in-range numbers', () => {
  let cursor = 0;
  const numbers = generateNumbers((max) => (cursor++ * 7) % max);
  assert.equal(numbers.length, 6);
  assert.equal(new Set(numbers).size, 6);
  assert.ok(numbers.every((number) => number >= 1 && number <= 45));
});

test('the first ordered ticket can be the selected ticket', () => {
  const selected = [1, 7, 13, 22, 34, 45];
  const result = simulateLottery(selected, () => 0.5 / TOTAL_COMBINATIONS);
  assert.equal(result.winningWeek, 1);
  assert.equal(result.winningGame, 1);
  assert.deepEqual(result.winningNumbers, selected);
  assert.equal(result.totalCost, TICKETS_PER_WEEK * TICKET_PRICE);
});

test('a fixed random value maps to the expected week, game, tickets, and cost', () => {
  const targetTrial = 245;
  const probability = 1 / TOTAL_COMBINATIONS;
  const fixedUnit = 1 - Math.pow(1 - probability, targetTrial - 0.5);
  const selected = [40, 41, 42, 43, 44, 45];
  const result = simulateLottery(selected, () => fixedUnit, () => 0);

  assert.equal(result.winningWeek, 3);
  assert.equal(result.winningGame, 45);
  assert.deepEqual(result.winningNumbers, [1, 2, 3, 4, 5, 6]);
  assert.equal(result.totalTickets, 300);
  assert.equal(result.totalCost, 300_000);
});
