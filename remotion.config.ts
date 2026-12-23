import fs from "node:fs";
import path from "node:path";
import { Config } from "@remotion/cli/config";

const remotionTmp = process.env.REMOTION_TMP || path.resolve(".remotion-tmp");
fs.mkdirSync(remotionTmp, { recursive: true });
process.env.TEMP = process.env.TMP = remotionTmp;

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
