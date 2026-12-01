const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { updateReadmeVersion } = require("../scripts/update-readme-version.cjs");

const releaseConfig = JSON.parse(fs.readFileSync(".releaserc.json", "utf8"));
const analyzerConfig = releaseConfig.plugins.find(
  ([name]) => name === "@semantic-release/commit-analyzer",
)[1];
const notesConfig = releaseConfig.plugins.find(
  ([name]) => name === "@semantic-release/release-notes-generator",
)[1];

test("maps Conventional Commits to the required release levels", async () => {
  const { analyzeCommits } = await import("@semantic-release/commit-analyzer");
  const analyze = async (message) =>
    analyzeCommits(analyzerConfig, {
      commits: [{ message }],
      cwd: process.cwd(),
      logger: { log() {} },
    });

  assert.equal(await analyze("feat: add a feature"), "minor");
  assert.equal(await analyze("fix: correct a bug"), "patch");
  assert.equal(await analyze("perf: improve throughput"), "patch");
  assert.equal(await analyze("revert: restore prior behavior"), "patch");
  assert.equal(await analyze("security: patch an exposure"), "patch");
  assert.equal(await analyze("remove: retire an obsolete command"), "patch");
  assert.equal(await analyze("feat!: change the public API"), "major");
  assert.equal(
    await analyze("fix: change the public API\n\nBREAKING CHANGE: old behavior removed"),
    "major",
  );
  for (const type of ["refactor", "docs", "test", "build", "ci", "style", "chore"]) {
    assert.equal(await analyze(`${type}: update internal project files`), null);
  }
});

test("generates public notes by category and hides internal maintenance", async () => {
  const { generateNotes } = await import("@semantic-release/release-notes-generator");
  const notes = await generateNotes(notesConfig, {
    commits: [
      { hash: "a1b2c3d", message: "feat: add tournament match previews" },
      { hash: "b2c3d4e", message: "fix: avoid duplicate result posts" },
      { hash: "c3d4e5f", message: "perf: reduce repeated API requests" },
      { hash: "d4e5f6a", message: "feat!: require explicit channel configuration" },
      { hash: "e5f6a7b", message: "remove: retire an obsolete command" },
      { hash: "f6a7b8c", message: "security: patch an exposure" },
      { hash: "a7b8c9d", message: "chore: update internal tooling" },
      { hash: "b8c9d0e", message: "refactor: reorganize internal modules" },
    ],
    lastRelease: { gitHead: "0000000000000000000000000000000000000000" },
    nextRelease: { version: "1.0.0", gitHead: "1111111111111111111111111111111111111111", gitTag: "v1.0.0" },
    options: { repositoryUrl: "https://github.com/abdukabirov/dota2-feed.git" },
    cwd: process.cwd(),
  });

  assert.match(notes, /### Added/);
  assert.match(notes, /### Fixed/);
  assert.match(notes, /### Changed/);
  assert.match(notes, /### Removed/);
  assert.match(notes, /### Security/);
  assert.match(notes, /BREAKING CHANGES/);
  assert.match(notes, /add tournament match previews/);
  assert.doesNotMatch(notes, /update internal tooling|reorganize internal modules/);
});

test("updates exactly one README version line and rejects invalid input", () => {
  const readme = "Current version: `1.0.0`\n";
  assert.equal(updateReadmeVersion(readme, "1.1.0"), "Current version: `1.1.0`\n");
  assert.throws(() => updateReadmeVersion(readme, "not-a-version"), /Invalid semantic version/);
  assert.throws(
    () => updateReadmeVersion(`${readme}${readme}`, "1.1.0"),
    /exactly one Current version line/,
  );
});
