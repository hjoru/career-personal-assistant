// 把設計稿和所有功能 skill 合成一個檔案 design/bundle.md，給 Gemini Canvas 等工具一次上傳。
//   node scripts/build-design-bundle.mjs
// 改了 design/SKILL.md 或 skills/*/SKILL.md 之後要重新產生。
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => readFileSync(join(root, ...p), "utf8").replace(/\r\n/g, "\n").trim();

export function bundle() {
  const names = readdirSync(join(root, "skills")).filter((n) => statSync(join(root, "skills", n)).isDirectory()).sort();
  const skills = names.map((n) => {
    const text = read("skills", n, "SKILL.md");
    if (/<\/?skill[\s>]/.test(text)) throw new Error(`skills/${n}/SKILL.md 裡不能有 <skill> 標籤`);
    return `<skill name="${n}">\n${text}\n</skill>`;
  });
  return [
    "<!-- 自動產生，請改 design/SKILL.md 或 skills/*/SKILL.md 後執行 node scripts/build-design-bundle.mjs -->",
    "",
    "> 這是合併版：前面是設計稿，最後的「附錄：功能 skill」是全部 " + names.length + " 個功能 skill，不用另外上傳。使用方式：上傳這個檔案，說「請照設計稿做第 1 階段」。",
    "",
    read("design", "SKILL.md"),
    "",
    "---",
    "",
    "## 附錄：功能 skill",
    "",
    "以下每個 `<skill>` 的內容就是第 6 節說的功能 skill 原文，照第 6 節的方式組成 AI 指示。",
    "",
    ...skills.flatMap((s) => [s, ""]),
  ].join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = join(root, "design", "bundle.md");
  const text = bundle();
  writeFileSync(out, text);
  console.log(`已產生 ${out}（${Buffer.byteLength(text)} bytes）`);
}
