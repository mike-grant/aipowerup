import fs from "fs/promises";
import path from "path";

export type AITool = "cursor" | "windsurf";

export interface AIPowerupConfig {
    tool: AITool;
    rulesDir: string;
    promptsDir: string;
}

const TOOL_PATHS: Record<AITool, { rulesDir: string }> = {
    cursor: {
        rulesDir: ".cursorrules", // Updated to correct Cursor path
    },
    windsurf: {
        rulesDir: ".windsurf/rules",
    },
};

const DEFAULT_CONFIG: AIPowerupConfig = {
    tool: "cursor",
    rulesDir: TOOL_PATHS.cursor.rulesDir,
    promptsDir: ".ai/wip",
};

export async function getConfig(): Promise<AIPowerupConfig> {
    try {
        const configPath = path.join(".ai", "config.json");
        const configContent = await fs.readFile(configPath, "utf-8");
        const userConfig = JSON.parse(configContent) as Partial<AIPowerupConfig>;

        // Always use the correct rules directory for the selected tool
        if (userConfig.tool && userConfig.tool in TOOL_PATHS) {
            userConfig.rulesDir = TOOL_PATHS[userConfig.tool].rulesDir;
        }

        return { ...DEFAULT_CONFIG, ...userConfig };
    } catch (error) {
        // If config doesn't exist, create default config
        await fs.mkdir(".ai", { recursive: true });
        await fs.writeFile(
            path.join(".ai", "config.json"),
            JSON.stringify(DEFAULT_CONFIG, null, 2),
        );
        return DEFAULT_CONFIG;
    }
}

export async function setAITool(tool: AITool): Promise<void> {
    const config = await getConfig();
    const newConfig = {
        ...config,
        tool,
        rulesDir: TOOL_PATHS[tool].rulesDir,
    };

    await fs.writeFile(
        path.join(".ai", "config.json"),
        JSON.stringify(newConfig, null, 2),
    );
}
