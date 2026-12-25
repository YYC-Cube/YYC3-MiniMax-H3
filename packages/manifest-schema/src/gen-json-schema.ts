/**
 * @file packages/manifest-schema/src/gen-json-schema.ts
 * Contract: single source of truth zod -> JSON Schema for the Python side.
 * Output: packages/manifest-schema/schema/manifest.schema.json (+ batches payload)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { batchesPayloadSchema, manifestSchema } from "./index";

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "schema");
fs.mkdirSync(outDir, { recursive: true });

for (const [name, schema] of [
  ["manifest.schema.json", manifestSchema],
  ["batches.schema.json", batchesPayloadSchema],
] as const) {
  const file = path.resolve(outDir, name);
  // 目标必须在 schema 目录内且文件名固定（防路径越界）
  if (!file.startsWith(outDir + path.sep) || path.basename(file) !== name) {
    throw new Error(`refuse out-of-dir schema path: ${name}`);
  }
  // zod v4 原生 toJSONSchema（zod-to-json-schema@3.25.2 与 zod 4 不兼容：definitions 输出为空 → schema 漂移）
  // target: draft-7 → nullable 输出为 [type, "null"]，Python jsonschema 可直接校验
  const json = z.toJSONSchema(schema, { target: "draft-7" });
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
  console.log("generated:", path.relative(process.cwd(), file));
}
