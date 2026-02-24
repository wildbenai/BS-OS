# Manus Automation Playbook for Ben Sutton

This document outlines how to leverage your Manus assistant (Bill) and its specialized skills to automate personal and social administration, reducing cognitive load and ensuring nothing falls through the cracks. The goal is to move from reactive requests to a proactive, automated system that prepares drafts for your final sign-off.

---

## Guiding Principles

1.  **Proactive, Not Passive:** The system is designed to anticipate needs and prepare drafts before you have to ask.
2.  **You Are the Final Check:** No message is ever sent, no purchase is ever made, and no decision is finalized without your explicit approval. The assistant prepares; you execute.
3.  **Copy-Paste Workflow:** All communication drafts will be delivered to you via Telegram, ready to be copied and pasted into the relevant platform (iMessage, WhatsApp, email, etc.).
4.  **Structured Choices:** To combat decision fatigue, you will be presented with a limited set of well-researched options, not open-ended questions.

---

## Automation Categories

### 1. Daily Morning Briefing

*   **What it does:** Kicks off the day with a clear, concise summary of your calendar and top priorities. It proactively offers to start the most critical personal task to build momentum.
*   **How it triggers:** Scheduled. Runs automatically every morning at 8:00 AM Sydney time.
*   **What Ben needs to provide upfront (one-time setup):**
    *   Read-only access to your primary Google Calendar.
*   **What the output looks like:**
    *   A single message in Telegram containing:
        *   A summary of today's calendar events.
        *   A reminder of any urgent personal tasks logged in the `inbox.md`.
        *   A direct question offering to start one specific task (e.g., "Shall I draft the RSVP for Sophie's friend's party?").
*   **What Ben's sign-off step looks like:**
    *   You simply reply "Yes" or "Go for it." The assistant then proceeds with the proposed task.
*   **How to make it even better:**
    *   **Google Calendar API Integration:** Allows the assistant to not only read but also create events (e.g., blocking out time for tasks using the 3x Rule) for your approval.

### 2. Birthday & Anniversary Management

*   **What it does:** Ensures you are always ahead of major dates for your wife, daughters, family, and friends. It handles reminders, gift sourcing, and card/message drafting.
*   **How it triggers:** Both scheduled and reactive.
    *   **Scheduled:** A daily process scans your calendar for any birthdays or anniversaries occurring in the next 2-4 weeks.
    *   **Reactive:** Triggers when you mention a date or a person's upcoming birthday.
*   **What Ben needs to provide upfront (one-time setup):**
    *   A dedicated calendar (or entries in your main calendar) with all important dates (birthdays, anniversaries).
*   **What the output looks like:**
    1.  **Initial Nudge:** A Telegram message 2 weeks out: "Heads up, Jordi's birthday is on [Date]. Would you like me to start sourcing gift ideas or draft a card message?"
    2.  **Gift Options:** A structured message with 2-3 specific, well-researched gift ideas, including product names, prices, and direct purchase links.
    3.  **Message Draft:** A warm, personal message draft ready for you to copy-paste into a card or message.
*   **What Ben's sign-off step looks like:**
    *   For gifts: You review the options and make the final purchase yourself using the provided link.
    *   For messages: You review the draft, approve it, and then copy-paste it to send.
*   **How to make it even better:**
    *   **Gift Preference File:** A simple markdown file listing ideas or known preferences for key people (Jordi, Issy, Sophie) to improve the quality of gift sourcing.

### 3. Kids' Party Planning

*   **What it does:** Acts as your event production assistant for your daughters' birthday parties, from initial brainstorming to day-of logistics.
*   **How it triggers:** Reactive. Triggered by you saying, "Let's start planning Issy's birthday party."
*   **What Ben needs to provide upfront (one-time setup):**
    *   A rough budget, guest count, and desired date.
*   **What the output looks like:** A series of outputs as the project progresses.
    *   **Venue/Activity Research:** A table comparing 3-4 potential venues or entertainers with costs, availability, and pros/cons.
    *   **Invitation Draft:** A text draft for the invitations.
    *   **Supply Checklist:** A markdown file with a checklist of all needed supplies (decorations, food, etc.).
    *   **Supplier Coordination:** Drafts of emails to vendors for you to approve and send.
*   **What Ben's sign-off step looks like:**
    *   You make the key decisions (e.g., "Let's book the community hall").
    *   You approve all draft communications before they are sent.
    *   You handle all payments and final bookings.
*   **How to make it even better:**
    *   **Contacts Integration:** Access to a contact list to pre-populate guest lists for invitations.

### 4. Gift Planning (General)

*   **What it does:** Systematizes all gift-giving occasions beyond birthdays (e.g., thank-you gifts, host gifts, Christmas).
*   **How it triggers:** Reactive. Triggered when you log a need (e.g., "I need a thank-you gift for my parents for babysitting").
*   **What Ben needs to provide upfront (one-time setup):**
    *   (Optional) A `gift_preferences.md` file with notes on what different people like.
*   **What the output looks like:**
    *   A structured message with 2-3 specific, purchase-ready gift ideas with links and prices.
*   **What Ben's sign-off step looks like:**
    *   You review the options and click the link to make the purchase yourself.
*   **How to make it even better:**
    *   **Amazon/Retailer API Integration:** Could potentially create a pre-filled shopping cart for you to simply check out.

### 5. Social Obligation Tracking

*   **What it does:** Catches and manages the small but important social tasks that can fall through the cracks, like sending a thank-you note or RSVPing to an event.
*   **How it triggers:** Reactive. The `adhd-external-brain` skill automatically logs any mention of a social obligation (e.g., "We got a gift from Sarah," "We were invited to dinner").
*   **What the output looks like:**
    *   The task is silently added to your `inbox.md`.
    *   During the morning briefing or at an appropriate time, the assistant will proactively ask: "I logged that you received a gift from Sarah. Shall I draft a thank-you note for you now?"
    *   The output is a message draft, ready for your approval.
*   **What Ben's sign-off step looks like:**
    *   You approve the draft and copy-paste it to the recipient.
*   **How to make it even better:**
    *   This workflow is already highly optimized for your needs.

### 6. Event Forward Planning

*   **What it does:** Looks 2-4 weeks into the future to identify personal and family events that require advance planning (e.g., booking ski trips, planning for school holidays, family travel).
*   **How it triggers:** Scheduled. A weekly process (e.g., every Monday) scans the calendar for major upcoming events.
*   **What Ben needs to provide upfront (one-time setup):**
    *   Key events, trips, and school holiday periods logged in your calendar.
*   **What the output looks like:**
    *   A proactive Telegram message: "Just looking ahead, the family ski trip to Thredbo is in 4 weeks. Accommodation gets tight. Shall I research and present 3 lodging options for us to book this week?"
*   **What Ben's sign-off step looks like:**
    *   You reply "Yes," review the presented options (e.g., a table of hotels/chalets with pricing), and then make the booking yourself.
*   **How to make it even better:**
    *   **Travel API Integration (e.g., Expedia, Booking.com):** Could provide real-time availability and pricing directly in the options summary.

### 7. Communication Drafting

*   **What it does:** Provides a first draft for almost any personal communication, removing the "blank page" problem.
*   **How it triggers:** Reactive. Triggered by you asking: "Can you draft a message to [person] about [topic]?"
*   **What Ben needs to provide upfront (one-time setup):**
    *   Nothing. The assistant uses the `soul.md` file to match your tone.
*   **What the output looks like:**
    *   A message in Telegram containing the draft, ready for you to copy-paste.
*   **What Ben's sign-off step looks like:**
    *   You review the draft for tone and accuracy, make any edits you see fit, and send it yourself.
*   **How to make it even better:**
    *   This workflow is core and well-optimized.

### 8. Idea Parking Lot

*   **What it does:** Safely captures all your non-urgent, strategic, or creative ideas so they are never lost but don't derail your current focus.
*   **How it triggers:** Reactive. The `adhd-external-brain` skill listens for phrases like "What if we..." or "I have an idea..." that isn't an immediate task.
*   **What the output looks like:**
    *   The assistant acknowledges the idea and confirms it has been saved: "That's an interesting thought. I've added it to your 'Parking Lot' file to review later so we don't lose it."
    *   The idea is appended to a `parking_lot.md` file in your workspace.
*   **What Ben's sign-off step looks like:**
    *   No sign-off needed for capture. You can periodically ask the assistant to review the parking lot with you (e.g., "Let's go through the parking lot").
*   **How to make it even better:**
    *   **Scheduled Review:** A recurring monthly task could be set up to automatically present the contents of the parking lot for your review, ensuring good ideas are eventually acted upon.
