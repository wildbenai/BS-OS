# Personal Assistant Skill Recommendations for ADHD Life Management

This document outlines the two best agent skills to convert for a Personal Assistant (PA) use case specifically tailored to helping individuals with ADHD manage their personal lives. These recommendations focus on reducing cognitive load, managing time blindness, and providing proactive support for life admin tasks.

---

## Recommendation 1: ADHD Daily Planner (Customized from LobeHub/OpenClaw)

### Source
Based on the **ADHD Daily Planner** by Erich Owens (converted by Mike Court), originally found in the [LobeHub Skills Marketplace](https://lobehub.com/skills/openclaw-skills-adhd-daily-planner).

### What it does
The ADHD Daily Planner is a specialized planning system that replaces traditional "rigid" scheduling with a flexible, shame-free framework. It includes:
- **Decision Tree Planning:** Automatically selects the right planning horizon (Right Now, Today, This Week) based on the user's current mental state.
- **The 3x Rule:** An estimation formula that automatically triples time estimates to account for ADHD time blindness.
- **Transition Buffers:** Explicitly schedules "stare at the wall" or "reset" time between tasks to prevent executive function burnout.
- **Crisis Mode:** A "break glass in case of emergency" mode that stops all planning and identifies exactly one tiny, non-intimidating next step.

### Why it's high-value for ADHD Life Admin
Individuals with ADHD often struggle with "planning paralysis" or hyperfocusing on the plan itself rather than the execution. This skill is high-value because it:
- **Reduces Decision Fatigue:** It doesn't ask "what do you want to do?"; it guides the user through a brain dump and then picks the top 3 things.
- **Validates the ADHD Experience:** By using terms like "Doom Boxes" and "Transition Buffers," it builds trust and reduces the shame often associated with abandoned neurotypical planners.
- **Manages Forward Planning:** It prevents the user from over-committing by enforcing a "3 Things" system for the day.

### Portability to Manus
**Excellent.** Manus can implement this skill by:
- **Web Browsing:** Sourcing details for the "3 things" (e.g., checking store hours for a task).
- **Code Execution:** Running a Python script to calculate realistic timelines using the 3x rule.
- **Messaging:** Sending proactive nudges via Telegram during the "Transition Buffers" to help the user switch tasks.
- **File Management:** Saving the "Morning Brain Dump" to a persistent markdown file for the user to review later.

---

## Recommendation 2: Casual Comms & Social Admin (Customized from Anthropic `internal-comms`)

### Source
Adapted from the **internal-comms** skill in the [Anthropic Skills Repository](https://github.com/anthropics/skills/tree/main/skills/internal-comms).

### What it does
While the original is for business, a converted **"Social Admin & Casual Comms"** version would handle the "Communication Drafting" and "Life Admin" requirements:
- **Drafting Personal Messages:** Writing thank-you notes, RSVPs, and "thinking of you" messages to friends and family.
- **Event Coordination:** Managing the back-and-forth for kids' birthday parties or spouse's dinner plans.
- **Gift Sourcing & Planning:** Researching gift ideas based on past mentions and sourcing them online.
- **Forward Planning Nudges:** Reminding the user of upcoming birthdays/anniversaries 2 weeks in advance and offering to draft the card or buy the gift.

### Why it's high-value for ADHD Life Admin
"Social friction"—the effort required to maintain relationships and handle RSVPs—is a major source of cognitive load for people with ADHD. This skill is high-value because it:
- **Eliminates the "Blank Page" Problem:** ADHD users often procrastinate on simple messages because they don't know how to start. This skill provides the draft immediately.
- **Reduces Cognitive Load:** It tracks the "obligations" (like a thank-you note for a gift) so the user doesn't have to hold it in their working memory.
- **Proactive Gift Sourcing:** It moves from "reminding" to "doing" by finding the actual product link, reducing the steps to completion.

### Portability to Manus
**High.** Manus is uniquely suited for this because:
- **Web Browsing:** It can find the perfect gift on Amazon or local stores and check RSVP links.
- **Subtasks:** It can delegate "find 3 gift ideas for a 5-year-old" to a subtask while the main agent drafts the party invite.
- **Communication:** It can send the drafted messages directly to the user for approval via Telegram.

---

## Proposed Custom Skill: "The ADHD External Brain" (SKILL.md)

If the above are not enough, I propose building **"The ADHD External Brain"** from scratch. This skill would act as the "glue" between the user's messy thoughts and their organized life.

### SKILL.md Content Preview:
```markdown
---
name: adhd-external-brain
description: A proactive life-admin skill that externalizes working memory and manages social/personal obligations.
---

# The ADHD External Brain

## Core Instructions
1. **Capture Everything:** Whenever the user mentions a date, a gift idea, or a "should do," immediately log it to `life_admin/inbox.md`.
2. **Proactive Nudging:** Every morning, check `inbox.md` and the calendar. Don't just list tasks; offer to *start* one (e.g., "I see you need to RSVP for Leo's party. Should I draft the message now?").
3. **Decision Fatigue Reduction:** If the user is overwhelmed, invoke "Choice Architecture"—present only 2 options at a time.
4. **Time Blindness Correction:** For any task, ask "How long do you think this takes?" and then apply the 3x multiplier to the schedule.

## Capabilities
- **Gift Sourcing:** Search the web for gift ideas based on the `preferences.md` file.
- **Drafting:** Use the `social_tone_guide.md` to write messages that sound like the user.
- **Calendar Sync:** Use the `calendar` tool to find conflicts before the user commits to a plan.
```

---

### Summary Table

| Feature | ADHD Daily Planner | Social Admin & Casual Comms |
| :--- | :--- | :--- |
| **Primary Goal** | Executive Function Support | Social Maintenance & Life Admin |
| **Key ADHD Benefit** | Reduces Planning Shame | Reduces Social Friction |
| **Manus Strength** | Code (3x Rule) & Nudges | Web Search & Drafting |
| **Complexity** | Medium (Logic-heavy) | High (Action-heavy) |
