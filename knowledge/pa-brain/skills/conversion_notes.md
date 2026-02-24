# Conversion Notes: Anthropic `frontend-design` to Manus Skill

This document outlines the decisions made when converting the `frontend-design` skill from the original Anthropic/Claude Code format to a Manus-compatible skill. The goal was to preserve the original skill's powerful design philosophy while adapting its implementation details to the Manus agent's specific capabilities.

## What Was Kept

The core design principles and aesthetic guidance from the original skill were preserved entirely, as they provide timeless, high-level direction that is tool-agnostic. This includes:

- **Core Philosophy**: The central idea of creating distinctive, production-grade frontend interfaces that avoid generic "AI slop" was maintained as the skill's primary goal.
- **Design Thinking**: The initial phase of committing to a bold aesthetic direction by considering **Purpose**, **Tone**, **Constraints**, and **Differentiation** was kept as the foundational first step.
- **Aesthetic Guidelines**: The detailed and descriptive guidance on **Typography**, **Color & Theme**, **Motion**, **Spatial Composition**, and **Backgrounds & Visual Details** was fully retained. These sections contain the most valuable and actionable creative advice.
- **Warnings and Principles**: The explicit warning against using generic, overused design patterns and the important principle of matching implementation complexity to the aesthetic vision were also carried over.

## What Was Adapted

Certain sections were adapted to align with the specific tools and workflows available within the Manus environment.

| Original (Anthropic/Claude) | Adapted (Manus) |
| :--- | :--- |
| Generic implementation step ("implement working code (HTML/CSS/JS, React, Vue, etc.)") | A more specific implementation step was added, instructing the agent to use the `webdev_init_project` tool to scaffold new projects. This provides a concrete starting point within the Manus ecosystem. |
| Mention of "Motion library for React when available" | This was broadened to suggest "libraries like Framer Motion," acknowledging that the Manus agent can install necessary dependencies via its shell access. |
| Implicit workflow | The skill was given a clearer, numbered structure (1. Design Thinking, 2. Implementation, 3. Frontend Aesthetics Guidelines) to better fit the procedural nature of how Manus agents execute tasks. |

## What Was Dropped

Elements specific to the Claude Code CLI environment or metadata conventions not used by Manus were removed to create a clean, focused skill.

- **YAML `license` Field**: The `license` field in the frontmatter was dropped, as the Manus skill format primarily relies on the `name` and `description` fields for discovery and activation.
- **Claude-Specific Language**: The final paragraph, which was a motivational message addressed to "Claude," was removed as it was specific to the original platform.
- **CLI-Specific Tooling**: While the original skill was high-level, any implicit assumptions about IDE integration or specific command-line tools were superseded by the explicit recommendation to use Manus's built-in `webdev_init_project` tool.
