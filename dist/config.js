import fs from "fs/promises";
import path from "path";
const TOOL_PATHS = {
    cursor: {
        rulesDir: ".cursorrules", // Updated to correct Cursor path
    },
    windsurf: {
        rulesDir: ".windsurf/rules",
    },
};
const DEFAULT_CONFIG = {
    tool: "cursor",
    rulesDir: TOOL_PATHS.cursor.rulesDir,
    promptsDir: ".ai/wip",
};
export async function getConfig() {
    try {
        const configPath = path.join(".ai", "config.json");
        const configContent = await fs.readFile(configPath, "utf-8");
        const userConfig = JSON.parse(configContent);
        // Always use the correct rules directory for the selected tool
        if (userConfig.tool && userConfig.tool in TOOL_PATHS) {
            userConfig.rulesDir = TOOL_PATHS[userConfig.tool].rulesDir;
        }
        return { ...DEFAULT_CONFIG, ...userConfig };
    }
    catch (_error) {
        // If config doesn't exist, create default config
        await fs.mkdir(".ai", { recursive: true });
        await fs.writeFile(path.join(".ai", "config.json"), JSON.stringify(DEFAULT_CONFIG, null, 2));
        return DEFAULT_CONFIG;
    }
}
export async function setAITool(tool) {
    const config = await getConfig();
    const newConfig = {
        ...config,
        tool,
        rulesDir: TOOL_PATHS[tool].rulesDir,
    };
    await fs.writeFile(path.join(".ai", "config.json"), JSON.stringify(newConfig, null, 2));
}
