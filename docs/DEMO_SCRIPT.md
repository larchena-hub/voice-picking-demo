# Two-minute demo

## 0:00 — Introduce the project

“This is a sanitized educational version of a voice-guided picking prototype I contributed to during an internship. Everything shown here is fictional. The focus is reliable state transitions, voice interaction, and recovery from incorrect input.”

## 0:20 — Show a normal pick

Choose Stationery set 1. Click Begin next pick → Arrived at location → Confirm location → Item picked. Enter `2`, confirm, and click Next task.

Explain that buttons, typed commands, and speech all feed the same state machine. The interface does not contain a separate implementation of the picking rules.

## 0:50 — Show an exception

On the second item, advance to quantity confirmation. Enter `1` instead of `3`. Show the mismatch message, click Retry this task, and enter `3`. The task is not completed until the quantity is corrected.

## 1:15 — Show missing-item recovery

Advance to the last item's picking screen. Click Item not found, then Skip and mark unresolved. Point out that the summary distinguishes completed and skipped tasks.

## 1:35 — Demonstrate speech or its fallback

Restart practice. Type `begin` and press Send command. If browser speech is available, enable the voice controls and use the displayed phrases. Use headphones to reduce prompt echo. If speech or microphone access is unavailable, continue with typed commands rather than claiming the microphone demo worked.

## 1:55 — Close with scope

“This demo shows the interaction model and engineering approach. It has deliberately fictional data and a limited frontend scope.”

For screenshots or a recording, capture only this demo window. Hide unrelated browser tabs, email, bookmarks, notifications, file paths, and account details.
