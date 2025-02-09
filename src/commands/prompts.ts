import { glob } from "glob";
import fs from "fs/promises";
import path from "path";

interface Prompt {
  heading: string;
  content: string;
}

interface PromptState {
  currentFile: number;
  currentPrompt: number;
}

const STATE_FILE = ".ai/prompt-state.json";

async function getState(): Promise<PromptState> {
  try {
    const content = await fs.readFile(STATE_FILE, "utf-8");
    return JSON.parse(content);
  } catch {
    return { currentFile: 0, currentPrompt: 0 };
  }
}

async function saveState(state: PromptState): Promise<void> {
  await fs.mkdir(path.dirname(STATE_FILE), { recursive: true });
  await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2));
}

async function resetState(): Promise<void> {
  try {
    await fs.unlink(STATE_FILE);
  } catch {
    // Ignore if file doesn't exist
  }
}

function parseMarkdownPrompts(content: string): Prompt[] {
  const lines = content.split("\n");
  const prompts: Prompt[] = [];
  let currentHeading = "";
  let currentContent: string[] = [];

  for (const line of lines) {
    if (line.startsWith("#")) {
      // If we have a previous prompt, save it
      if (currentHeading && currentContent.length > 0) {
        prompts.push({
          heading: currentHeading,
          content: currentContent.join("\n").trim(),
        });
      }
      currentHeading = line.replace(/^#+\s*/, "").trim();
      currentContent = [];
    } else {
      currentContent.push(line);
    }
  }

  // Don't forget to add the last prompt
  if (currentHeading && currentContent.length > 0) {
    prompts.push({
      heading: currentHeading,
      content: currentContent.join("\n").trim(),
    });
  }

  return prompts;
}

export async function runPrompts(
  options: { dir?: string; next?: boolean } = {},
) {
  try {
    const promptsDir = options.dir || ".ai/wip";

    // Get all .md files in the specified directory
    const files = await glob("*.md", { cwd: promptsDir });

    // Sort files naturally (this will handle numeric prefixes correctly)
    files.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (files.length === 0) {
      console.error("No prompt files found in", promptsDir);
      process.exit(1);
    }

    // If not "next", reset the state to start from beginning
    if (!options.next) {
      await resetState();
    }

    const state = await getState();

    // Check if we've completed all prompts
    if (state.currentFile >= files.length) {
      console.log(
        'All prompts have been completed. Run without "next" to start over.',
      );
      process.exit(0);
    }

    const currentFile = files[state.currentFile];
    const content = await fs.readFile(
      path.join(promptsDir, currentFile),
      "utf-8",
    );
    const prompts = parseMarkdownPrompts(content);

    // Check if we've completed all prompts in current file
    if (state.currentPrompt >= prompts.length) {
      state.currentFile++;
      state.currentPrompt = 0;
      await saveState(state);

      // If there are more files, process the first prompt of next file
      if (state.currentFile < files.length) {
        return runPrompts({ dir: promptsDir, next: true });
      } else {
        console.log(
          'All prompts have been completed. Run without "next" to start over.',
        );
        process.exit(0);
      }
    }

    // Output current prompt
    const prompt = prompts[state.currentPrompt];
    console.log(prompt.content);

    // Update state for next prompt
    state.currentPrompt++;
    await saveState(state);
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error("Failed to run prompts:", error.message);
    } else {
      console.error("Failed to run prompts: Unknown error");
    }
    process.exit(1);
  }
}
