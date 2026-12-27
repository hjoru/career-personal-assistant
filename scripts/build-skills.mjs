// 把 skills/*/SKILL.md 打包成 artifact/skills.js（artifact 的預設 AI 指示就是這些 SKILL.md）
// 用法：node scripts/build-skills.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export function bundle() {
  const dir = join(root, "skills");
  const skills = {};
  for (const name of readdirSync(dir).sort()) {
    const f = join(dir, name, "SKILL.md");
    if (existsSync(f)) skills[name] = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
  }
  return "// 自動產生，請改 skills/*/SKILL.md 後執行 node scripts/build-skills.mjs\nwindow.JH_SKILLS = " + JSON.stringify(skills, null, 1) + ";\n";
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(join(root, "artifact", "skills.js"), bundle());
  console.log("已更新 artifact/skills.js");
}
