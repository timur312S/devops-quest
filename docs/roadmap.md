# Roadmap — 1.5.0

Current: 90 authored Russian lessons; partial RU/EN interface and English day 1;
shared stable progress; one four-section JSON backup with preview and undo;
protected library imports; return navigation; media pauses on inactive screens;
79 local tests. This does not assert full English localization or Middle qualification.

Recent editorial work deepened days 58 and 90, replaced identical English phrases
in days 19–90, and added a three-role mock interview guide. Only the guide is
new; the main interactive interview still uses the existing network case.

Next priorities:

1. Complete and review the English interface, diagrams, models and remaining 89 lessons.
2. Broaden real local independent practice across the later modules.
3. Convert the three-role guide into persistent interactive sessions with transparent rubrics.
4. Test navigation, accessibility and full backup import/undo on real browsers,
   mobile viewports and multiple tabs, including failure conditions.
5. Independent technical review and learner feedback; avoid equating read/self-rated
   progress with verified competence.

The first public release passed GitHub CI, documented in verification.md.
New release checks are local unless a separate CI run is explicitly recorded.
AWS deployment remains a separate operation. Accounts, cloud progress sync and
automatic AI scoring are not implemented. Private book editions are not distributed.
