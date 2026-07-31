## ADDED Requirements

### Requirement: Shared skeleton drives the pet display
The system SHALL render the desktop pet as a Pixi display-object tree with a shared joint hierarchy (at minimum: hip, torso, head, armL, armR, legL, legR) whose local transforms are controlled by animation clips rather than by swapping full-body PNG frames.

#### Scenario: Default idle pose on boot
- **WHEN** the pet renderer finishes initializing with a personality
- **THEN** the skeleton is visible in the idle clip (or idle rest pose) with feet anchored near the bottom center of the pet view

#### Scenario: Facing flips without new art
- **WHEN** the renderer is asked to face left or right
- **THEN** the root (or equivalent) is horizontally mirrored and joint clips continue to play correctly

### Requirement: State maps to animation clips
The system SHALL map pet behavioral states `idle`, `walk`, `grabbed`, and `release` to animation clips that update joint poses over time. Looping clips MUST loop; one-shot clips (e.g. release) MUST complete and allow return to idle when the behavior layer requests it.

#### Scenario: Walk while roaming
- **WHEN** behavior enters `walk`
- **THEN** the walk clip plays and limb joints visibly alternate

#### Scenario: Grab and release feedback
- **WHEN** behavior enters `grabbed` then `release`
- **THEN** the corresponding clips play without requiring per-state PNG assets

### Requirement: Personality is outfit and palette, not a new skeleton
The system SHALL apply INTJ and ESFP differences via palette and/or swappable part skins on the same skeleton. Switching personality MUST NOT rebuild a different bone topology.

#### Scenario: Switch personality recolors or respins parts
- **WHEN** personality changes between `intj` and `esfp`
- **THEN** visible colors and/or part skins update while the skeleton and active clip mapping remain the same family

#### Scenario: Feet stay stable across personality switch
- **WHEN** personality is switched while idle
- **THEN** the foot anchor does not jump by more than a negligible visual amount at the configured display height (~120px)

### Requirement: Phase 1 Graphics skin then Phase 2 pixel skin
The system SHALL support a Graphics-based placeholder skin for early validation and a pixel-part skin that mounts on the same joint attach points. Runtime Phase 1 MUST NOT require action-frame PNGs under `public/characters/**` to animate.

#### Scenario: Animate without action PNGs
- **WHEN** character action PNG files are absent
- **THEN** idle, walk, grab, and release clips still animate via the procedural skin

#### Scenario: Pixel skin replaces Graphics at same mounts
- **WHEN** the pixel skin is enabled for a personality
- **THEN** parts attach to the same joints previously used by Graphics placeholders

### Requirement: Interaction target remains bindable for drag
The procedural pet SHALL expose a single interactive display object (root container or dedicated hit area) that supports pointer events so drag/grab controllers can attach without depending on a loaded PNG sprite texture.

#### Scenario: Pointer target accepts drag wiring
- **WHEN** the drag controller attaches to the pet interactive target
- **THEN** pointerdown on the pet hit region is received by that target
