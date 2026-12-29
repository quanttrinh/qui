/// <reference types="node" />
import type { Logger } from "@stencil/core/internal";

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { type Config } from "../../config";
import { type PandaDriver } from "../../panda/panda-driver";
import { generateThemeCss } from "../../panda/theme-css";

interface StylesPluginOptions {
  config: Config;
  driver: PandaDriver;
  logger: Logger;
}

interface StylePluginContext {
  addWatchFile(path: string): void;
}

/** Generates `styled-system`, which Stencil needs before it reads any component. */
function codegen(config: Config): void {
  const binary = existsSync(config.binary.pandaPackage)
    ? config.binary.pandaPackage
    : config.binary.pandaWorkspace;
  execFileSync(binary, ["codegen"], { cwd: config.root, stdio: ["ignore", "ignore", "inherit"] });
}

/** Leaves unchanged files alone so watch builds do not retrigger themselves. */
function writeIfChanged(file: string, contents: string): void {
  if (!existsSync(file) || readFileSync(file, "utf8") !== contents) {
    writeFileSync(file, contents);
  }
}

/** The Panda config and the theme modules it imports. */
async function configFiles(config: Config): Promise<string[]> {
  const theme = await readdir(config.source.theme, { recursive: true });
  return [
    ...config.configInputs,
    ...theme.filter((file) => file.endsWith(".ts")).map((file) => join(config.source.theme, file)),
  ];
}

function modifiedTimes(files: string[]): string {
  return files.map((file) => `${file}:${statSync(file).mtimeMs}`).join("\n");
}

/**
 * Runs Panda codegen up front, then writes the shared and theme stylesheets at
 * the start of every build.
 */
export function stylesPlugin({ config, driver, logger }: StylesPluginOptions) {
  codegen(config);
  let configVersion: string | undefined;
  let running: Promise<void> | undefined;

  async function generate(files: string[]): Promise<void> {
    const version = modifiedTimes(files);
    if (version !== configVersion) {
      if (configVersion !== undefined) {
        logger.info("[qui] Panda config changed, regenerating styled-system");
        codegen(config);
        await driver.reload();
      }
      configVersion = version;
      writeIfChanged(config.file.themeCss, await generateThemeCss(config));
    }
    writeIfChanged(config.file.sharedCss, await driver.generateStyles());
  }

  return {
    name: "qui-styles",
    async buildStart(this: StylePluginContext): Promise<void> {
      const files = await configFiles(config);
      for (const file of files) {
        this.addWatchFile(file);
      }
      // Stencil starts several bundles at once; they share one run.
      running ??= generate(files).finally(() => {
        running = undefined;
      });
      await running;
    },
  };
}
