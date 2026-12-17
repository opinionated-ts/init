import { type Options } from "semantic-release";

export default {
  branches: ["main", { name: "insiders", prerelease: true }, { name: "canary", prerelease: true }],
  plugins: [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    "@semantic-release/github",
  ],
} satisfies Options;
