# MindTools Next — clinical preview release checklist

Status: design preview, not approved for patient use. Review only fictional information. This checklist does not establish regulatory compliance or clinical effectiveness.

## Automated verification
- [x] Build 10: 176 functional smoke checks passed in Chromium and WebKit (40 worksheets and 40 handouts in each).
- [x] Build 12: deployed to the preview site.
- [ ] Latest commit: all automated functional and regression checks passed.
- [ ] Review latest axe accessibility findings and layout report; resolve or document each finding.
- [ ] Backup export, invalid backup rejection, cancelled restore, successful restore, persistence and deletion checked in both engines.
- [ ] Test populated cards, repeated practice, timer stop/pause, changing schedule, and print/PDF output.

## Physical device acceptance (fictional information only)
Test on iPhone Safari, installed iPhone home-screen app, iPad Safari, and a desktop browser. Record model, OS/browser version, date, reviewer and build.
- [ ] First visit, welcome dialog, navigation and text enlargement.
- [ ] VoiceOver: meaningful labels, reading order, focus, sliders, dialogs, diagrams and emergency links.
- [ ] Touch: category cards, buttons, horizontal diagrams, calendar, no clipped content.
- [ ] Dark mode and increased system text size.
- [ ] Complete a worksheet, save a card, revisit and revise it; favorite/unfavorite.
- [ ] Schedule, edit, mark done and remove a practice.
- [ ] Leave an active timed exercise; verify sound and motion stop.
- [ ] Close/reopen, go offline after successful first load, recover online.
- [ ] Export a fictional backup; restore, cancel and erase; verify deletion survives reload.
- [ ] Print a handout and inspect page breaks, text, diagrams and answers.

## Clinical review
For each worksheet and its handout, an appropriate clinician should verify source fidelity, clinical accuracy, scope, medical cautions, trauma-informed choice, comprehensible instructions, realistic claims, inclusive wording, consistency across interactive and printable versions, and relevance to meaningful functioning. Document reviewer, date, evidence and any corrections. Prioritize pain pacing and PEM, panic/medical triage, medication education, blood pressure, headache, diabetes/hypoglycemia, crisis and interpersonal safety. The existing adaptation is not a substitute for individualized care.

- [ ] My Stress Map
- [ ] Square Breathing
- [ ] Thinking Traps
- [ ] Reverse the Cycle of Depression
- [ ] The Pain Gate
- [ ] Grounding 5-4-3-2-1
- [ ] My SMART Goal
- [ ] Reverse the Cycle of Anxiety
- [ ] Better Sleep Plan
- [ ] Window of Tolerance
- [ ] Values Compass
- [ ] My Craving Plan
- [ ] Muscle Relaxation
- [ ] Pain Pacing
- [ ] Self-Compassion
- [ ] Blood Pressure and Stress
- [ ] Fight, Flight, Freeze
- [ ] Panic in the Body
- [ ] Core Beliefs
- [ ] Wise Mind
- [ ] Ride the Emotion Wave
- [ ] Grief and Loss
- [ ] Drop the Rope
- [ ] Headaches and Migraines
- [ ] Diabetes: Sugar, Stress and Mood
- [ ] My Quit Plan
- [ ] Problem-Solving
- [ ] The Four Horsemen and Their Antidotes
- [ ] Stress and Resilience
- [ ] ACCEPTS: Get Through a Hard Moment
- [ ] Behavioral Chain Analysis
- [ ] Seven Attitudes of Mindfulness
- [ ] Acceptance and Persistence
- [ ] Pain, Thoughts and Feelings
- [ ] How Sleep Works
- [ ] Healthy Plate and Heart-Healthy Eating
- [ ] Starting a Medicine for Mood
- [ ] Assertive Communication
- [ ] GIVE and FAST
- [ ] Building Strong Relationships

## Production privacy and release gates
- [ ] Deploy to a separately controlled HTTPS origin (not merely a different path on the current GitHub Pages domain); confirm scope and cache isolation from the original app.
- [ ] Review data flows, storage and deletion, backup exposure, speech services, hosting logs, shared-device risks, applicable privacy duties, and accessibility requirements with qualified reviewers.
- [ ] Review backup schema and migration, untrusted restore input, dependency and supply-chain risks, and security headers supported by chosen host.
- [ ] Establish versioning, rollback, issue reporting, and a responsible maintainer.
- [ ] Obtain explicit clinical and technical release sign-off before using real patient information.
- [ ] Preserve the original repository and baseline copy; no merge or replacement without explicit approval.

## Current links
- Preview: https://calpsychbills.github.io/MindTools-Next/
- QA runs: https://github.com/calpsychbills/MindTools-Next/actions
