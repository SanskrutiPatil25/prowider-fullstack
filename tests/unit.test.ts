import test from "node:test";
import assert from "node:assert/strict";
import { choose } from "../services/rotation";
const all = new Set([1, 2, 3, 4, 5, 6, 7, 8]);
test("rotation and mandatory rules", () => {
  assert.deepEqual(choose(1, all, 0).picked, [2, 3]);
  assert.deepEqual(choose(1, all, 3).picked, [4, 2]);
  assert.deepEqual(choose(2, all, 0).must, [5]);
  assert.deepEqual(choose(3, all, 8).picked, [2]);
  assert.equal(choose(1, new Set([2, 3, 4]), 0).ok, false);
});
