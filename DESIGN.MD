# DocuLab design system (Draftboard reference)

## Creative direction

DocuLab uses the editorial, studio-ivory and cobalt direction from the Draftboard reference for focused internal writing and calm team collaboration. The UI should feel like a restrained publishing tool rather than a generic dashboard.

## Color

| Token | Value |
| --- | --- |
| `primary` | `#0037B0` |
| `primary-container` | `#1D4ED8` |
| `secondary` | `#006C4A` |
| `secondary-container` | `#82F5C1` |
| `tertiary` | `#7F2500` |
| `surface` | `#FAF8FF` |
| `surface-container-lowest` | `#FFFFFF` |
| `surface-container-low` | `#F3F2FE` |
| `surface-container-high` | `#E8E7F3` |
| `surface-container-highest` | `#E2E1ED` |
| `surface-variant` | `#E0E1F4` |
| `on-surface` | `#1A1B23` |
| `on-surface-muted` | `#434655` |
| `outline-variant` | `#C4C5D7` |

## Typography

- **Display:** Newsreader for workspace and editorial headings.
- **Body and labels:** Plus Jakarta Sans.
- **Metadata and status:** JetBrains Mono.
- Display scale: 40px/48px desktop; 28px/34px compact/mobile.
- Headline scale: 28px/36px and 20px/28px.
- Body scale: 16px/26px and 14px/21px.
- Label scale: 14px/20px and 12px/16px.

## Shape and spacing

- Controls use 4px or 8px radii, not pill-shaped cards.
- Status badges and counters may be fully rounded.
- Core gutters: 8px, 16px, 24px, 32px, 48px.
- Cards and inputs use restrained 1px `outline-variant` edges.
- Floating dialogs may use the small `0 8px 24px rgb(26 27 35 / 7%)` shadow.

## Components

### Buttons

- Primary: cobalt fill, white label, 8px radius.
- Secondary: white fill, subtle outline, `on-surface` label.
- Hover transitions use 100ms ease-out.
- Destructive actions use `tertiary`; success uses `secondary`.

### Inputs

- White surface with `outline-variant` edge.
- Focus changes to `primary` with a soft two-pixel ring.
- Validation errors are explicit text near the field or action.

### Workspace

- Sticky white application bar with DocuLab identity, active title, access badge, and save state.
- Document lists separate “Owned by you” and “Shared with you.”
- The editor uses a quiet left rail, a centered native DOCX surface, and compact sharing modal.
- Edit activity opens as a fixed right-side drawer with a 300ms slide and backdrop fade.
- Owner-only controls remain visible as disabled/absent for shared users rather than implying access.

## Accessibility

- Preserve visible keyboard focus.
- Keep labels programmatic for title, file, email, and editor content.
- Do not convey save or access state by color alone; always include text.
- Use semantic headings, navigation landmarks, buttons, and dialogs.

## Reference

This system mirrors the “Draftboard — Collaborative Document Workspace” Stitch project used for the application frontend.
