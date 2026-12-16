# Screen layout and information organisation for HSK Reader (phone, Android WebView)

Research date: 2026-12-16. Scope: navigation structure, vertical-scroll reduction, touch targets and control semantics, typography/density for hanzi + pinyin + gloss, and session-screen layout. Claims are tied to the sources in section (d); anything labelled **[opinion]** is my inference for this app, not something a source states.

---

## (a) Summary

HSK Reader's scrolling complaint is mostly a chrome-and-ordering problem, not a content-volume problem. The app stacks a header band, a six-item top tab row, a second (now scrollable) sub-row, and sometimes a third switch before any content appears, then puts configuration rows and explanatory paragraphs above the thing the user came to do. Both platform guideline sets converge on the same remedy: a persistent bottom navigation bar of 3–5 top-level destinations ([Android/M3](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns), [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)), one visible secondary layer at most (tabs are "not [to] be nested" per [Material](https://m1.material.io/components/tabs.html)), and task screens whose primary action is pinned so it is "always visible even when scrolling" ([Android](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)). NN/g's eyetracking shows users still spend 57% of viewing time above the fold and 74% in the first two screenfuls ([NN/g 2018](https://www.nngroup.com/articles/scrolling-and-attention/)), so whatever is below the setup rows and paragraphs is being under-seen. The patterns with real measured backing are: progressive disclosure (improves learnability, efficiency, error rate — [NN/g](https://www.nngroup.com/articles/progressive-disclosure/)), visible-over-hidden navigation (hidden nav cut discoverability by >20% — [NN/g](https://www.nngroup.com/articles/hamburger-menus/)), physical touch-target minimums (1 cm × 1 cm — [NN/g](https://www.nngroup.com/articles/touch-target-size/)), and accordions used selectively (good when the user needs only a few sections, bad when they need most of them — [NN/g](https://www.nngroup.com/articles/accordions-complex-content/)). Sticky headers, bottom sheets and FABs are sound but are expert guidance rather than measured effects, and NN/g explicitly calls the "thumb reach" rationale for bottom sheets "largely incorrect" ([NN/g](https://www.nngroup.com/articles/bottom-sheet/)). Every comparable app (Duolingo, HelloChinese, Pimsleur, Anki) runs a 5-item bottom bar or a deck-list hub and a session screen with the prompt on top and the action docked at the bottom; Pleco is the outlier with a top-left sidebar, and its own forum shows one-handed users complaining about it.

---

## (b) Prioritised recommendations

Ordered by expected impact on the "constant scrolling" complaint relative to effort. P1 = do first.

### P1-1. Replace the six top text tabs with a 5-item bottom navigation bar; fold Progress into Today

- **Pattern:** Bottom navigation bar with Today, Read, Listen, Speak, Words. Progress becomes a summary card at the top of Today plus a full screen reachable from that card (and from the gear). Settings stays behind the gear in the top app bar.
- **Why (evidence):**
  - "The navigation bar can hold three to five navigation destinations across the same hierarchy level" and it is the primary navigation pattern for "parent layout views" ([Android design guide](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)). The original Material spec says "Three to five top-level destinations of similar importance" and to avoid going above five because tap targets end up too close ([Material bottom navigation](https://m1.material.io/components/bottom-navigation.html)).
  - Apple: "it's generally easier to navigate among fewer tabs" and "Avoid overflow tabs… The More tab makes it harder for people to reach and notice content on tabs that are hidden" ([HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)).
  - NN/g: tab bars "are persistent… always visible on the screen, whether the user scrolls down the page or not", and with more than 5 options it is hard to keep touch targets at optimum size ([NN/g mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/)).
  - Reachability: 49% of observed phone users held the device one-handed, 36% cradled ([Hoober, UXmatters](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)); the Android guide notes a drawer is worse than a nav bar "because users must reach for the top bar on compact sizes" ([Android](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)). Spotify's move of its menu to the bottom reportedly raised clicks 9% overall and 30% on menu items ([Smashing](https://smashingmagazine.com/2020/02/design-mobile-apps-one-hand-usage/)) — single-company anecdote, treat as weak evidence.
  - Material's own exclusion list: bottom nav should not hold "Views containing user preferences or settings" ([Material bottom navigation](https://m1.material.io/components/bottom-navigation.html)) — Progress is closer to a status view than a destination. **[opinion]** that Progress belongs on Today.
- **What changes in HSK Reader:** Header band shrinks to a single 48–56 px top app bar (title + gear). Six text tabs disappear from the top. A 64–80 px icon+label bar is docked at the bottom. Net: roughly one full row of chrome removed from the top of every screen, and the switch between Read/Listen/Speak/Words becomes a thumb action. Keep labels to single words (Apple: "Use single words whenever possible").

### P1-2. Turn the Speak tab into a hub of activity cards; open each activity full-screen (hub-and-spoke), not as a third tab layer

- **Pattern:** Speak shows a vertical list of 7 activity cards (Drills, Tones, Characters, Tone map, Fix it, Cadence, OPI), each with a one-line status (e.g., "12 due · last 2 days ago") and a single filled Start button. Tapping opens the session as its own screen with a back arrow; the bottom nav may hide during the session (Apple allows hiding only for modal/self-contained views; a session qualifies **[opinion]**).
- **Why (evidence):**
  - Material: "Tabs should not be nested" and "Do not include a set of tabbed content within a tab" ([Material tabs](https://m1.material.io/components/tabs.html)). HSK Reader currently has top tabs → Speak sub-tabs → OPI two-way switch: three levels.
  - NN/g on tabs: "The fewer tabs, the better"; when tabs overflow "the tab bar often becomes a carousel", making hidden tabs less discoverable ([NN/g Tabs, used right](https://www.nngroup.com/articles/tabs-used-right/)). The horizontally scrollable strip we just added is exactly that carousel; NN/g also warns the "weak information scent from the visible categories may prevent them from guessing what items are hidden" ([NN/g mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/)).
  - Hub-and-spoke "can work well in task-based websites and apps" when users stay in one branch per session, at the cost of "an extra step (back to the hub)" ([NN/g mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/)). A drill session is one branch per session, so the extra step is paid once.
  - Visible beats hidden: hidden navigation cut content discoverability by more than 20% and made mobile tasks 15% slower than combo navigation ([NN/g hamburger menus](https://www.nngroup.com/articles/hamburger-menus/)) — so a visible hub list is preferable to an overflow menu.
  - Precedent: Anki's deck list → study screen; Pimsleur's lesson screen lists practice modes "below the main audio lesson" ([screensdesign Pimsleur](https://screensdesign.com/showcase/pimsleur-language-learning)); Duolingo's Practice Hub is "a dashboard featuring a… hero card with a Start button and sections for conversation and skill practice" ([screensdesign Duolingo](https://screensdesign.com/apps/duolingo-language-lessons/)).
- **What changes:** The Speak sub-row and the OPI inner switch are deleted. Inside the OPI session, "Prompts & role-plays | Script builder" becomes a 2-segment segmented control in the session's top bar (closely related subviews — [HIG segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls.md)). Session screens gain ~90–100 px of vertical space (two chrome rows gone). Apply the same hub treatment to Read/Listen/Words if they have sub-rows.

### P1-3. Give every session screen a fixed three-zone layout: prompt pinned top, scrolling middle, action bar docked bottom

- **Pattern:** (1) Top: thin progress bar + the prompt (hanzi / pinyin / gloss, audio button) in a non-scrolling region. (2) Middle: the only scrolling area, holding the user's attempt, transcript, and feedback. (3) Bottom: a docked action bar with one filled primary button (Record / Check / Next) and at most one secondary. Feedback appears in the middle zone and swaps the bottom button from Check → Continue; the prompt stays visible.
- **Why (evidence):**
  - Android: "For actions of the highest importance, a FAB provides a large and prominent button… Provide only one action at a time at this level" and "Use Scaffold to pin a FAB, to ensure it's always visible even when scrolling" ([Android design guide](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)).
  - Anki study screen: question in the card area, "tap anywhere in the card area in order to show the answer", then 2–4 answer buttons in the bottom area with counters beneath ([AnkiMobile manual](https://docs.ankiweb.net/ankimobile/study-screen)). AnkiDroid's maintainers dropped the option to place answer buttons at the top because "It is not ergonomic, and it is replaceable by gestures" ([AnkiDroid forum](https://forums.ankiweb.net/t/new-study-screen-official-thread/67394)). One user's complaint in the same thread is instructive: when feedback icons moved to the bottom, "if I want to be sure I pressed the right button I have to look down between every card" — so put feedback near the prompt, not only at the button.
  - Duolingo exercise screens: "a top progress bar", prompt, answer grid, "a Check button"; after answering, "a green feedback banner" and "a Continue button" ([screensdesign Duolingo](https://screensdesign.com/apps/duolingo-language-lessons/)); a Medium walkthrough confirms "the grey line at the top of the screen is a progress bar" and a "'you are correct' banner" after Check ([UsabilityGeek](https://medium.com/usabilitygeek/ux-case-study-duolingo-ade986ec7450)).
  - HelloChinese speaking: "There is little mic (microphone) icon at the bottom of the screen", tap to start/stop, rated, and a "can't do it now" escape button ([LTL review](https://ltl-school.com/hellochinese/)).
  - Pleco flashcard test: card shown with parts hidden plus a "Reveal" button, then correct/incorrect or 1–6 quality buttons, with "Left-handed UI" and "Reverse button order" options ([Pleco Android manual](https://android.pleco.com/manual/310/flash.html)).
  - Feedback must not hide the question: "Keep the question and the relevant choice inspectable when feedback appears"; "A bottom sheet that covers every answer can force someone to memorize what they selected"; use "explicit status text and icons rather than red and green alone" ([screensdesign quiz feedback](https://screensdesign.com/articles/mobile-quiz-wrong-answer-feedback-ux/)).
  - NN/g: "Keep major CTAs above the fold" ([NN/g scrolling and attention](https://www.nngroup.com/articles/scrolling-and-attention/)).
- **What changes:** Drills, Fix it, Cadence and OPI all adopt the same shell. On a 915 px viewport with a 56 px top bar, ~140 px prompt zone and ~80 px action bar, the middle zone still gets ~640 px, enough for attempt + feedback without the user ever losing the prompt or the record button. Add a "Can't speak now → type/skip" secondary like HelloChinese **[opinion]**.

### P1-4. Collapse setup/config rows behind a one-line summary with a "Change" affordance

- **Pattern:** Each study screen opens with the primary content and a single summary line ("HSK 2 · 10 items · Pinyin on · Audio auto  **Change**"). Tapping Change opens the chips/segmented controls in a modal bottom sheet (or an inline expander). Defaults are remembered.
- **Why (evidence):**
  - Progressive disclosure "improves 3 of usability's 5 components: learnability, efficiency of use, and error rate"; the feared drawback of a limited mental model was found "groundless" ([NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)). The two design decisions it names: "get the right split between initial and secondary features" and "It must be obvious how users progress from the primary to the secondary disclosure levels" — hence a visible, labelled Change control.
  - Baymard's accordion-checkout work: "it's key that accordion checkouts collapse the past checkout steps into summaries" ([Baymard](https://baymard.com/blog/accordion-checkout-usability)) — the same summary-line idea.
  - Bottom sheets "are used to present extra information, contextual controls, or both" and are "especially useful when users are likely to need to refer to the main, background information"; but "they aren't suited for displaying always needed information or tools" ([NN/g bottom sheet](https://www.nngroup.com/articles/bottom-sheet/)). Config is occasional, so it fits; the Record button is always needed, so it does not go in a sheet.
  - Google/AnswerLab's 119-session study: "Feature your primary calls-to-action in your most prominent site space" with "secondary tasks available through menus or below the fold" ([Google Principles of Mobile Site Design](https://www.thinkwithgoogle.com/_qs/documents/3524/multi-screen-moblie-whitepaper_research-studies_2.pdf)).
- **What changes:** Every chip row / segmented row that sits above the content today moves into the sheet. First screenful of each tab becomes: summary line → first content item or Start button. This is the single biggest removal of pre-content height.

### P1-5. Move explanatory paragraphs into just-in-time help

- **Pattern:** Replace each explanatory paragraph with a one-line heading plus an ⓘ "How this works" disclosure (expander or sheet). Show a first-run hint once, one interaction at a time, then never again.
- **Why (evidence):**
  - Users "tend to dismiss [instructional overlays] quickly and do not read thoroughly", mobile users "even worse due to limited time and fragmented attention"; "Presenting hints one-by-one, at the right moment, makes it a lot easier for users to understand and learn instructions"; avoid chains of tips ([NN/g instructional overlays](https://www.nngroup.com/articles/mobile-instructional-overlay/)).
  - Eyetracking: "Relevance trumps page length" and readers "treat clicks like currency", so hidden content needs descriptive headings ([NN/g accordions for complex content](https://www.nngroup.com/articles/accordions-complex-content/)).
- **What changes:** Each Speak activity's intro paragraph becomes a subtitle under the card title on the hub, with the full text one tap away. Inside sessions, instructions appear as a short placeholder in the attempt area ("Tap Record, say the sentence, tap Stop") that disappears after the first attempt **[opinion]**.

### P2-6. Use accordions only for lists the user samples, never for content they must read through; fix the accordion mechanics

- **Pattern:** Accordions are right for long sentence/word lists where the user opens one item at a time. They are wrong for the active drill's content, for anything that must be compared, and for the setup rows (those go in a sheet, P1-4).
- **Why (evidence):**
  - "If people need most of the subtopics to get the full story, an accordion is not the way to go"; on small screens, for loosely related content "Collapsing the information is a better alternative" ([NN/g accordions for complex content](https://www.nngroup.com/articles/accordions-complex-content/)).
  - Mobile-specific failure modes: auto-scrolling the expanded section to the top made users think "they navigated to a new page", so avoid scroll-on-open or treat Back as collapse; Zappos' "Collapse" button went unrecognised by every tester, whereas Amazon's sticky accordion header "was a lot more usable"; default-expanding the first item hid the page structure ([NN/g accordions on mobile](https://www.nngroup.com/articles/mobile-accordions/)).
  - "Accordions are particularly useful on mobile devices, where they work better than tabs due to the limited screen space" ([NN/g Tabs, used right](https://www.nngroup.com/articles/tabs-used-right/)).
- **What changes:** In the accordions we just added: no scroll-to-top on expand, header stays sticky while its body is open, one open at a time only if items are independent, no "Collapse all" pill, and items do not default-open. Where the list is the drill queue (user will go through all of them), prefer a one-item-at-a-time session (P1-3) over an accordion.

### P2-7. Fix control semantics: one filled button per region; segmented for 2–5 exclusive states; chips for larger or dynamic sets; tabs only for navigation

- **Pattern:** 
  - Filled button: exactly one per screen region, the primary action (Start, Record, Check).
  - Outlined/tonal: secondary actions (Skip, Replay). Text button: tertiary (View details).
  - Segmented control: single choice among 2–5 closely related states or subviews; nouns, equal widths; never mixed with actions; never navigation.
  - Chips: filters/options when there are more than 5 or the set is dynamic (e.g., HSK level tags).
  - Tabs: navigation among sibling content only; "Don't use segmented buttons for secondary or tertiary navigation."
- **Why (evidence):**
  - Apple: "Keep the number of prominent buttons to one or two per view. Presenting too many prominent buttons increases cognitive load"; "Use style — not size — to visually distinguish the preferred choice" ([HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons.md)). Android: filled "should be used sparingly, ideally for only one action on a page" ([Android Compose buttons](https://developer.android.com/develop/ui/compose/components/button)).
  - Apple segmented controls: "Aim for… no more than about five segments on iPhone"; "Don't assign actions to segments in a control that otherwise represents selection state"; "Use nouns or noun phrases"; "For switching between completely separate sections of an app, use a tab bar instead" ([HIG Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls.md)).
  - Material segmented buttons "help people select options, switch views, or sort elements" and are "typically used in cases where there are only 2-5 options"; use chips "when you need to show more than five options" ([Flutter M3 SegmentedButton](https://api.flutter.dev/flutter/material/SegmentedButton-class.html); [Android segmented button](https://developer.android.com/develop/ui/compose/components/segmented-button)).
  - eBay's M3-based system: "Segmented buttons affect section-level views and should not be considered a replacement for navigational tabs"; "Don't use segmented buttons for secondary or tertiary navigation" ([eBay Playbook](https://playbook.ebay.com/design-system/components/segmented-button)).
  - Material tabs: "Group tabs together hierarchically", "Use either all text labels or all icon labels" ([Material tabs](https://m1.material.io/components/tabs.html)).
- **What changes:** Audit every pill row. Rows that pick a state → segmented (≤5) or chips (>5). Rows that do things → one filled + outlined/text. The visual difference (filled vs outlined vs joined segments vs rounded chips) is what tells the user which job a control does; identical pills remove that signal, which is the root of the "buttoning" complaint.

### P2-8. Enforce touch-target minimums and spacing across the strip, chips, list rows and accordion headers

- **Pattern:** Hit area ≥48×48 dp (Android) / 44×44 pt (Apple) even when the visual is smaller; ≥8 px gaps; whole list rows tappable; WCAG 24 px is a legal floor, not a target.
- **Why (evidence):**
  - "Ensure all touch targets are at least 48 dp, even if this extends past the UI element visual" ([Android accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility)). Apple: default control 44×44 pt, minimum 28×28 pt; "Consider spacing between controls as important as size… about 12 points of padding around elements that include a bezel" ([HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility.md)); "a button needs a hit region of at least 44x44 pt" ([HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons.md)).
  - NN/g's physical rule: "minimum size should be 1cm × 1cm (0.4in x 0.4in)" (from Parhi, Karlson & Bederson 2006), thumb impact area averages 2.5 cm, crowding "increases the chance of a slip" ([NN/g touch target size](https://www.nngroup.com/articles/touch-target-size/)).
  - WCAG 2.5.8 requires 24×24 CSS px with a spacing exception, and points to 2.5.5's 44×44 for important controls ([W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)).
- **What changes:** The scrollable Speak strip (if retained anywhere) gets 48 px tall items; chips get ≥40 px visual with 48 px hit padding; accordion headers are full-width, full-row tappable; bottom nav items ≥64 px tall. On a 412 px wide viewport at ~2.6 px/mm, 1 cm ≈ 38–40 CSS px, so 44–48 px is the right target.

### P2-9. Standardise the hanzi / pinyin / gloss type stack and offer two densities

- **Pattern:** 
  - List row (compact): line 1 = hanzi 18–20 px + pinyin 12–13 px inline (secondary colour); line 2 = gloss 14–15 px, single line, ellipsised. ~56–64 px per row.
  - Focus item (session prompt): hanzi 28–34 px, pinyin 14–16 px directly above or below, gloss 16–17 px; no more than three type styles on screen.
  - Density toggle Compact / Comfortable in Settings **[opinion]**.
- **Why (evidence):**
  - Platform scales: M3 bodyLarge 16/24, bodyMedium 14/20, titleMedium 16/24, titleLarge 22/28, headlineSmall 24/32, headlineMedium 28/36 ([Android M3 typography](https://developer.android.com/develop/ui/compose/designsystems/material3)); iOS default Body 17/22, Subhead 15/20, Footnote 13/18, Caption 12/16, Title 2 22/28, Title 1 28/34 ([HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography.md)). Android: "Don't make the body size any smaller than 12 sp" ([Android accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility)).
  - Apple on leading: tight leading is acceptable "in a list row", but "If you need to display three or more lines of text, avoid tight leading even in areas where height is limited"; "Minimize the number of typefaces you use" ([HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography.md)).
  - Line length: 50–75 characters for Latin body text; WCAG 1.4.8 says 80 or fewer, "40 or fewer for Chinese, Japanese, or Korean" ([Baymard line length](https://baymard.com/blog/line-length-readability)). At 412 px and 18 px hanzi that is ~22 characters per line, comfortably under 40.
  - Pleco's compact row: "first line consists of the headword followed by Pinyin, second line is the first line of the definition"; headword "colored based on their (Mandarin) tone"; font sizes and list layout user-configurable ([Pleco Android manual](https://android.pleco.com/manual/310/dict.html)). HelloChinese lets the learner choose "whether you display pinyin, characters or both" ([LTL review](https://ltl-school.com/hellochinese/)).
  - Contrast on the dark theme: ≥4.5:1 for text, 3:1 for icons/surfaces ([Android accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility); [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility.md)) — pinyin in a dim secondary colour is where this usually fails.
- **What changes:** The three-line stacked item (hanzi / pinyin / English each on its own line, ~90–110 px) is reserved for the focused item; everything in a list uses the two-line row. A 20-item list drops from ~2,000 px to ~1,200 px of scroll.

### P2-10. Budget chrome height per screen and let the top bar collapse on scroll

- **Pattern:** Target ≤25% of the 915 px viewport for persistent chrome: top app bar ≤56 px, optional secondary row ≤48 px, bottom bar 64–80 px. Any header band above the app bar collapses on scroll-down and returns on scroll-up (300–400 ms).
- **Why (evidence):**
  - "The top navigation bar… takes up valuable real estate above the fold"; "the overall chrome may add up wasting too much space on the page" ([NN/g mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/)).
  - Sticky headers: keep tap targets ≥1 cm and text ~16 pt, then "minimize any additional vertical height beyond those sizes"; the content-to-chrome ratio "is even more important on mobile devices"; partially persistent slide-in should be "roughly 300–400ms" ([NN/g sticky headers](https://www.nngroup.com/articles/sticky-headers/)).
  - Apple's current iOS tab bar can minimise on scroll and re-expand on tap or scroll-to-top ([HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)).
- **What changes:** The header band is merged into the app bar; the band's streak/stat content moves to Today. Session screens may hide the bottom nav entirely (modal context).

### P3-11. Re-order each tab so the first screenful holds the primary CTA and the first content item, with a visible "more below" signifier

- **Why (evidence):** 57% of viewing time is above the fold, 74% in the first two screenfuls; "Reserve the top of the page for high-priority content", "Keep major CTAs above the fold", "Include signifiers (such as cut-off text) to tell people that there is content below the fold" ([NN/g scrolling and attention](https://www.nngroup.com/articles/scrolling-and-attention/)). Google's study: "A shorter menu with distinct categories is easier for mobile visitors to navigate" ([Google](https://www.thinkwithgoogle.com/_qs/documents/3524/multi-screen-moblie-whitepaper_research-studies_2.pdf)).
- **What changes:** Today = next action card + due counts first, streaks/stats second. Words = search/filter summary line + first due words; stats below. Let the last visible card be partially cut off rather than padding to a clean edge.

### P3-12. Keep a compact mode-switcher inside long sessions to offset the hub-and-spoke "extra step"

- **Why (evidence):** Hub-and-spoke "incurs an extra step (back to the hub) for each use of the navigation" ([NN/g mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/)). Apple: segmented controls suit switching "between closely related subviews" ([HIG Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls.md)).
- **What changes [opinion]:** The session's top bar title is a tappable menu ("Drills ▾") listing sibling activities, so a user who alternates Tones ↔ Drills does not round-trip through the hub. This is a low-cost mitigation, not a replacement for the hub.

---

## (c) What the comparable apps do

| App | Top-level navigation | Sub-modes | Session / study screen | Hanzi + pinyin + gloss | Source |
|---|---|---|---|---|---|
| **Duolingo** | Bottom navigation bar (icon tabs; Learn path, Practice Hub for Super users, quests via chest icon, leaderboard, profile; free users reach practice from a heart icon in the top bar) | Home is a single vertical path, "a clear path to follow"; Practice Hub is "a dashboard featuring a… hero card with a Start button and sections for conversation and skill practice" | Top progress bar → prompt → answer grid → **Check** button at bottom; after answering, "a green feedback banner" and a **Continue** button | n/a (Chinese course shows hanzi with pinyin toggle; not verified in these sources) | [Duolingo blog: path](https://blog.duolingo.com/new-duolingo-home-screen-design/), [Duolingo blog: core tabs](https://blog.duolingo.com/core-tabs-redesign), [screensdesign](https://screensdesign.com/apps/duolingo-language-lessons/), [UsabilityGeek](https://medium.com/usabilitygeek/ux-case-study-duolingo-ade986ec7450) |
| **Anki / AnkiDroid** | Deck list (hub) → study screen (spoke) | Tools behind a gear at bottom-right of the study screen | Top bar (deck, add, edit, browse) → card area ("tap anywhere in the card area in order to show the answer") → 2–4 answer buttons at bottom showing next interval → counters. AnkiDroid 2.23 dropped top-placed buttons: "not ergonomic, and it is replaceable by gestures"; toolbar can move to bottom | Card templates are user-defined | [AnkiMobile manual](https://docs.ankiweb.net/ankimobile/study-screen), [AnkiDroid forum](https://forums.ankiweb.net/t/new-study-screen-official-thread/67394) |
| **Pleco** | Search-first screen; "The button at the top left corner brings up the sidebar menu" (history, flashcards, reader, OCR, settings); top-right button cycles search modes | Top tabs on the definition screen; developer says choices favour "ease-of-use and clarity rather than ergonomics" and doubted large-phone one-handed use (2014); one-handed users complained controls were out of thumb reach | Flashcard test: card with parts hidden + "Reveal" button → correct/incorrect or 1–6 quality buttons; "Left-handed UI" and "Reverse button order" options; info bar at top (timer, score, etc.) | Result row: "first line consists of the headword followed by Pinyin, second line is the first line of the definition"; tone-coloured headword; fonts and list layout configurable | [Pleco dict manual](https://android.pleco.com/manual/310/dict.html), [Pleco flashcards manual](https://android.pleco.com/manual/310/flash.html), [Pleco forums 2014](https://www.plecoforums.com/goto/post?id=33956), [Pleco forums 4.0](https://plecoforums.com/posts/58102/) |
| **HelloChinese** | Five sections: Learn, Stories, Immerse, Practice, Me | Learn = map of lesson modules ("Topics are in groups of 8", 3–5 lessons each); Practice = Pronunciation and Characters courses, drills, Game Center | Speaking: "little mic (microphone) icon at the bottom of the screen", tap to start/stop, rated; "can't do it now" escape; grammar word highlighted gold, tap for explanation; character box with three small buttons beneath | User chooses "whether you display pinyin, characters or both" | [FluentU review](https://www.fluentu.com/blog/chinese/hellochinese-review/), [LTL review](https://ltl-school.com/hellochinese/) |
| **Pimsleur** | Five bottom tabs: "Learn, Practice, Speak, Enrich, Profile" | Lesson screen organises practice modes (Flash Cards, Quick Match, Speak Easy, Speed Round, Reading) stacked "below the main audio lesson"; lesson selector is "a grid of numbered audio lessons… and a Start button" | Audio player with driving mode (±10 s); quiz = "four selectable… translation cards" | Romanised version shown "where applicable" | [screensdesign Pimsleur](https://screensdesign.com/showcase/pimsleur-language-learning), [Ling review](https://ling-app.com/blog/pimsleur-review/) |

Pattern across the table: four of five use a ≤5-item bottom bar or a hub list; all five put the action (answer, grade, mic, Check) at the bottom and the prompt at the top; none nests a second tab row inside a tab.

---

## (d) Sources

Platform guidelines
- Android / Material 3 — Layouts and navigation patterns: https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns
- Material (original spec) — Bottom navigation: https://m1.material.io/components/bottom-navigation.html
- Material (original spec) — Tabs: https://m1.material.io/components/tabs.html
- SAP Fiori for Android (M3 mirror) — Tabs usage: https://www.sap.com/design-system/fiori-design-android/v26-4/components/m3-standard-components/tabs/usage
- SAP Fiori for Android (M3 mirror) — Navigation bar usage: https://www.sap.com/design-system/fiori-design-android/v26-1/components/m3-standard-components/navigation-bar/usage
- Android Compose — Segmented button: https://developer.android.com/develop/ui/compose/components/segmented-button
- Flutter (M3) — SegmentedButton class: https://api.flutter.dev/flutter/material/SegmentedButton-class.html
- Android Compose — Button hierarchy: https://developer.android.com/develop/ui/compose/components/button
- Android — Accessibility foundations (48 dp, 12 sp, contrast): https://developer.android.com/design/ui/mobile/guides/foundations/accessibility
- Android — Material 3 type scale: https://developer.android.com/develop/ui/compose/designsystems/material3
- Apple HIG — Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars.md
- Apple HIG — Segmented controls: https://developer.apple.com/design/human-interface-guidelines/segmented-controls.md
- Apple HIG — Buttons: https://developer.apple.com/design/human-interface-guidelines/buttons.md
- Apple HIG — Accessibility (44 pt, spacing, type minimums): https://developer.apple.com/design/human-interface-guidelines/accessibility.md
- Apple HIG — Typography (Dynamic Type tables, leading): https://developer.apple.com/design/human-interface-guidelines/typography.md
- eBay Playbook — Segmented button: https://playbook.ebay.com/design-system/components/segmented-button
- W3C — Understanding WCAG 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum
- 9to5Google — Material 3 Expressive navigation changes: https://9to5google.com/2025/05/14/material-3-expressive-navigation/

Research / evidence
- NN/g — Scrolling and Attention (2018 eyetracking): https://www.nngroup.com/articles/scrolling-and-attention/
- NN/g — Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/
- NN/g — Accordions for Complex Content: https://www.nngroup.com/articles/accordions-complex-content/
- NN/g — Accordions on Mobile: https://www.nngroup.com/articles/mobile-accordions/
- NN/g — Tabs, Used Right: https://www.nngroup.com/articles/tabs-used-right/
- NN/g — Mobile Navigation Patterns: https://www.nngroup.com/articles/mobile-navigation-patterns/
- NN/g — Hamburger Menus and Hidden Navigation Hurt UX Metrics: https://www.nngroup.com/articles/hamburger-menus/
- NN/g — Flat vs. Deep Hierarchy: https://www.nngroup.com/articles/flat-vs-deep-hierarchy/
- NN/g — Sticky Headers: https://www.nngroup.com/articles/sticky-headers/
- NN/g — Bottom Sheets: https://www.nngroup.com/articles/bottom-sheet/
- NN/g — Touch Target Size: https://www.nngroup.com/articles/touch-target-size/
- NN/g — Instructional Overlays and Coach Marks: https://www.nngroup.com/articles/mobile-instructional-overlay/
- Baymard — Line Length Readability: https://baymard.com/blog/line-length-readability
- Baymard — Accordion Checkout Usability: https://baymard.com/blog/accordion-checkout-usability
- Google/AnswerLab — Principles of Mobile Site Design (119 sessions): https://www.thinkwithgoogle.com/_qs/documents/3524/multi-screen-moblie-whitepaper_research-studies_2.pdf
- Hoober — How Do Users Really Hold Mobile Devices? (1,333 observations): https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- Smashing Magazine — Design Mobile Apps for One-Hand Usage: https://smashingmagazine.com/2020/02/design-mobile-apps-one-hand-usage/
- Ohio State BUX — Accordions vs Tabs (small internal tests): https://bux.osu.edu/blog/accordions-vs-tabs
- screensdesign — Mobile quiz wrong-answer feedback UX: https://screensdesign.com/articles/mobile-quiz-wrong-answer-feedback-ux/

Comparable apps
- Duolingo blog — New home screen (path): https://blog.duolingo.com/new-duolingo-home-screen-design/
- Duolingo blog — Core tabs redesign: https://blog.duolingo.com/core-tabs-redesign
- screensdesign — Duolingo screens: https://screensdesign.com/apps/duolingo-language-lessons/
- UsabilityGeek — UX case study: Duolingo: https://medium.com/usabilitygeek/ux-case-study-duolingo-ade986ec7450
- Anki — AnkiMobile study screen manual: https://docs.ankiweb.net/ankimobile/study-screen
- AnkiDroid forum — New study screen official thread: https://forums.ankiweb.net/t/new-study-screen-official-thread/67394
- Pleco — Android manual, Dictionary: https://android.pleco.com/manual/310/dict.html
- Pleco — Android manual, Flashcards: https://android.pleco.com/manual/310/flash.html
- Pleco forums — One-handability and UI bloat (2014): https://www.plecoforums.com/goto/post?id=33956
- Pleco forums — Feedback on 4.0: https://plecoforums.com/posts/58102/
- FluentU — HelloChinese review: https://www.fluentu.com/blog/chinese/hellochinese-review/
- LTL — HelloChinese review: https://ltl-school.com/hellochinese/
- screensdesign — Pimsleur showcase: https://screensdesign.com/showcase/pimsleur-language-learning
- Ling — Pimsleur review: https://ling-app.com/blog/pimsleur-review/

Notes on evidence quality
- m3.material.io pages require JavaScript and could not be fetched; M3 figures above come from Google's developer.android.com pages, the Flutter M3 docs, and SAP's M3-based Fiori guidance, which quote the same numbers.
- NN/g sticky-header and bottom-sheet articles are expert guidance without reported user data; NN/g scrolling, progressive-disclosure, hamburger and touch-target articles cite studies.
- Hoober's grip percentages are observational (2013); the author later said his reach diagrams are unreliable and that "People touch the center of the screen" — use the grip split, not the thumb-zone heat map.
- The Spotify 9%/30% figure is a single company anecdote relayed by Smashing Magazine.
- Duolingo's exercise-screen anatomy is reconstructed from screenshot alt text and a third-party walkthrough, not from Duolingo documentation.
