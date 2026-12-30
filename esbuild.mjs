import * as fs from "node:fs";
import * as path from "node:path";
import * as esbuild from "esbuild";

const watch = process.argv.includes("--watch");
const outdir = "dist";

/** Bundled packages must still ship their license texts. */
function writeLicenses(metafile) {
  const packages = new Set();
  for (const input of Object.keys(metafile.inputs)) {
    const match = input.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
    if (match) {
      packages.add(match[1]);
    }
  }
  packages.add("node_modules/vscode-oniguruma");

  const sections = [...packages].sort().map((dir) => {
    const { name, version, license } = JSON.parse(
      fs.readFileSync(path.join(dir, "package.json"), "utf8"),
    );
    const texts = fs
      .readdirSync(dir)
      .filter((file) => /^(licen[cs]e|notice|copying)/i.test(file))
      .map((file) => fs.readFileSync(path.join(dir, file), "utf8").trim());
    return [`${name} ${version} (${license})`, ...texts].join("\n\n");
  });
  fs.writeFileSync(
    path.join(outdir, "THIRD_PARTY_LICENSES.txt"),
    `${sections.join(`\n\n${"-".repeat(80)}\n\n`)}\n`,
  );
}

const assetsPlugin = {
  name: "assets",
  setup(build) {
    build.onEnd(({ errors, metafile }) => {
      if (errors.length > 0) {
        return;
      }
      if (!fs.readdirSync(outdir).some((file) => file.endsWith(".node"))) {
        throw new Error("The native audio files are missing from the bundle");
      }
      fs.copyFileSync(
        "node_modules/vscode-oniguruma/release/onig.wasm",
        path.join(outdir, "onig.wasm"),
      );
      writeLicenses(metafile);
    });
  },
};

fs.rmSync(outdir, { recursive: true, force: true });

const options = {
  entryPoints: ["src/extension.ts"],
  bundle: true,
  outdir,
  platform: "node",
  format: "cjs",
  // VS Code 1.94, the oldest supported version, runs extensions on Node.js 20.
  target: "node20",
  external: ["vscode"],
  // Its ES module entry loads the native files in a way that esbuild cannot
  // follow, which would leave them out of the package without an error.
  alias: {
    "node-web-audio-api": "./node_modules/node-web-audio-api/index.cjs",
  },
  // The audio library has one native file per platform. Copy them next to the
  // bundle, which loads only the one it needs.
  loader: { ".node": "copy" },
  assetNames: "[name]",
  minify: !watch,
  sourcemap: watch,
  metafile: true,
  logLevel: "info",
  plugins: [assetsPlugin],
};

if (watch) {
  const context = await esbuild.context(options);
  await context.watch();
} else {
  await esbuild.build(options);
}
