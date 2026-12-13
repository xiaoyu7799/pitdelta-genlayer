import {
  chain,
  read,
  finalized,
  leaderReceipt,
  deployedCode,
  hash,
  encode,
  slim,
} from "./runtime.mjs";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const json = async (p) => JSON.parse(await readFile(p));
const deployment = await json("deployment.json");
const { address, source, sourceSha256, transaction } = deployment;
const { browser, rejection, reason, keys, pages, publicKey } = await json("evidence/cases.json");
await chain();
const bytes = await readFile(source);
assert.equal(hash(bytes), sourceSha256);
assert.equal(await deployedCode(address), bytes.toString());
const lint = await json("evidence/lint-deployed.json");
assert(
  lint.output.ok &&
    lint.sourceMatches &&
    lint.exitCode === 0 &&
    lint.deployedSourceSha256 === sourceSha256,
);
const receipts = await Promise.all(
  [transaction, ...browser, rejection, ...pages].map(async (h) => {
    const tx = await finalized(h);
    assert.equal(tx.to_address.toLowerCase(), address.toLowerCase());
    const leader = leaderReceipt(tx);
    const votes = Object.values(tx.consensus_data.votes);
    assert(votes.filter((v) => v === "agree").length > votes.length / 2, h);
    const error = leader.genvm_result?.stderr?.match(
      /ValueError: ([A-Z_]+)/,
    )?.[1];
    if (h === rejection) {
      assert.equal(leader.execution_result, "ERROR");
      assert.equal(error, reason);
    } else assert.equal(leader.execution_result, "SUCCESS", h);
    return {
      ...slim(tx),
      execution: leader.execution_result,
      error,
      equivalenceOutputs: Object.keys(leader.eq_outputs ?? {}),
    };
  }),
);
const states = await Promise.all(
  keys.map((k) => read(address, "inspect", [k])),
);
const actors = receipts.map((t) => t.from_address.toLowerCase());
assert.equal(receipts.length, 8);
assert.notEqual(actors[1], actors[3]);
for (const [i, s] of states.entries()) {
  assert.equal(s.owner, actors[1 + 2 * i]);
  assert.equal(s.status, i ? "WON" : "MISSED");
  assert.equal(s.delta, i ? 0 : 100);
  assert.equal(s.driver, i ? 81 : 4);
  assert.equal(s.field.length, 14);
  assert(receipts[2 + 2 * i].equivalenceOutputs.length);
}
assert.deepEqual(states[0].field, states[1].field);
const title = await read(address, "title", [9165, 20]).catch(async () => {
  const { publicClient } = await import("./runtime.mjs");
  return publicClient.readContract({
    address,
    functionName: "title",
    args: [9165, 20],
    transactionHashVariant: "latest-final",
  });
});
assert.equal(title, keys[1]);
const live = await read(address, "inspect", [publicKey]);
assert.equal(actors.at(-2), actors.at(-1));
assert.equal(live.status,"SHARED");
assert.equal(live.owner,actors.at(-2));
assert.deepEqual(live.field,[[25000,2],[25000,24]]);
assert(receipts.at(-1).equivalenceOutputs.length);
states.push(live);
const report = { deployment, sourceMatches: true, receipts, states };
if (process.argv.includes("--save"))
  await writeFile("evidence/verification.json", encode(report) + "\n");
else
  assert.deepEqual((await json("evidence/verification.json")).states, states);
console.log(
  "Source matched.",
  receipts.length,
  "FINALIZED receipts verified.",
  states.map((s) => s.status),
);
