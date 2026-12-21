import { describe, expect, it } from "vitest";
import { DUELS, getDuel, playSide, startSide, type Duel, type SideRun } from ".";

function playAll(d: Duel): [SideRun, SideRun] {
  let a = startSide(d.a);
  let b = startSide(d.b);
  for (const r of d.rounds) {
    a = playSide(a, r.a.op, r.a.arg);
    b = playSide(b, r.b.op, r.b.arg);
  }
  return [a, b];
}

describe("duels", () => {
  it("every duel plays to the end with real steps on both sides", () => {
    for (const d of DUELS) {
      const [a, b] = playAll(d);
      expect(a.perRound.length, d.id).toBe(d.rounds.length);
      expect(b.perRound.every((c) => c > 0), d.id).toBe(true);
      expect(a.steps.length, d.id).toBeGreaterThan(0);
    }
  });
  it("array vs list: the list wins at the front, the array at the back", () => {
    const [arr, list] = playAll(getDuel("array-vs-list")!);
    for (const i of [0, 1, 2]) expect(list.perRound[i]!).toBeLessThan(arr.perRound[i]!);
    for (const i of [3, 4, 5]) expect(arr.perRound[i]!).toBeLessThan(list.perRound[i]!);
  });
  it("sorted inserts: the AVL ends far cheaper than the BST", () => {
    const [bst, avl] = playAll(getDuel("bst-vs-avl")!);
    for (const i of [-3, -2, -1]) expect(avl.perRound.at(i)!).toBeLessThan(bst.perRound.at(i)!);
  });
  it("collisions: probing pays more than chaining for the innocent key", () => {
    const [chain, probe] = playAll(getDuel("chaining-vs-probing")!);
    expect(probe.perRound[4]!).toBeGreaterThan(chain.perRound[4]!);
  });
  it("small sorts: insertion wins shuffled and sorted, merge only wins reversed", () => {
    const [ins, mer] = playAll(getDuel("insertion-vs-merge")!);
    for (const i of [0, 1]) expect(ins.perRound[i]!).toBeLessThan(mer.perRound[i]!);
    expect(ins.perRound[2]).toBe(mer.perRound[2]);
    expect(mer.perRound[3]!).toBeLessThan(ins.perRound[3]!);
  });
  it("quicksort wins except on sorted input, its worst case", () => {
    const [bub, qs] = playAll(getDuel("bubble-vs-quick")!);
    for (const i of [0, 3]) expect(qs.perRound[i]!).toBeLessThan(bub.perRound[i]!);
    expect(bub.perRound[1]!).toBeLessThan(qs.perRound[1]!);
  });
});
