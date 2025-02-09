import axios from "axios";
import fs from "fs/promises";
import path from "path";
import { getConfig } from "../config.js";
const API_ENDPOINTS = {
    cursor: "https://cursorlist.com/api/rules",
    windsurf: "https://windsurfai.com/api/rules", // example endpoint
};
export async function downloadRules(options) {
    try {
        const config = await getConfig();
        const apiBase = API_ENDPOINTS[config.tool];
        if (!apiBase) {
            throw new Error(`Unsupported AI tool: ${config.tool}`);
        }
        if (options.rule) {
            await downloadSpecificRule(options.rule, config.rulesDir, apiBase, config.tool);
        }
    }
    catch (error) {
        if (error instanceof Error) {
            console.error("Failed to download rules:", error.message);
        }
        else {
            console.error("Failed to download rules: Unknown error");
        }
        process.exit(1);
    }
}
async function downloadSpecificRule(ruleName, outputDir, apiBase, tool) {
    const response = await axios.get(`${apiBase}/${encodeURIComponent(ruleName)}`);
    const rule = response.data;
    if (!rule) {
        throw new Error(`Rule "${ruleName}" not found`);
    }
    await fs.mkdir(outputDir, { recursive: true });
    if (tool === "cursor") {
        // For Cursor, append to rules.json
        let existingRules = [];
        try {
            const existingContent = await fs.readFile(path.join(outputDir, "rules.json"), "utf-8");
            existingRules = JSON.parse(existingContent);
        }
        catch (_error) {
            // File doesn't exist yet, start with empty array
        }
        // Add or update the rule
        const ruleIndex = existingRules.findIndex((r) => r.name === rule.name);
        if (ruleIndex >= 0) {
            existingRules[ruleIndex] = rule;
        }
        else {
            existingRules.push(rule);
        }
        await fs.writeFile(path.join(outputDir, "rules.json"), JSON.stringify(existingRules, null, 2));
    }
    else {
        // For other tools, save as individual files
        const fileName = `${ruleName.toLowerCase().replace(/\s+/g, "-")}.json`;
        await fs.writeFile(path.join(outputDir, fileName), JSON.stringify(rule, null, 2));
    }
    console.log(`✅ Rule "${ruleName}" saved to ${outputDir}`);
}
