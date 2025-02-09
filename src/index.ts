#!/usr/bin/env node
import { Command } from "commander";
import { runPrompts } from "./commands/prompts";
import { setAITool } from "./config";

const program = new Command();

program
    .name("aipowerup")
    .description("CLI tools for AI Coding and Cursor integration")
    .version("0.1.0");

program
    .command("use")
    .description("Set the AI tool to use (cursor or windsurf)")
    .argument("<tool>", "The AI tool to use (cursor or windsurf)")
    .action(async (tool) => {
        if (tool !== "cursor" && tool !== "windsurf") {
            console.error('Invalid tool. Must be either "cursor" or "windsurf"');
            process.exit(1);
        }
        await setAITool(tool);
        console.log(`✅ Now using ${tool}`);
    });

program
    .command("run")
    .description("Run prompts from .ai/wip/*.md")
    .argument("[action]", 'Optional action: "next" to advance to next prompt')
    .action((action) => runPrompts({ next: action === "next" }));

program.parse();
