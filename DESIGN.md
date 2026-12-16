# StartDeck visual baseline

Approved direction: 2026-10-17. Quiet, compact desktop tools. This document and
`frontend/src/assets/design-system.css` define the baseline for migrated UI.

## Scope and migration

The first complete pilot is the TAPD configuration panel. Shared components keep
their existing APIs and default appearance; panels opt in with
`AppModalShell appearance="baseline"`. Migrate one complete experience at a time,
then delete its replaced local control and overlay styling. Do not apply a global
theme rewrite or change persistence, authorization, connector behavior or APIs.

**Homepage navigation icons are explicitly excluded.** Preserve their current
size, shape, radius, spacing, image treatment, labels, wrapping, ordering and
interaction. The reviewed homepage mockup does not authorize changing this area.
Do not modify IconShape, GridPanel or homepage icon CSS for this migration.

## Shared visual language

- Genre: restrained desktop/workbench UI. Content determines layout; no marketing
  headings, decorative charts, gradients, glass layers or card-inside-card stacks.
- Light: warm near-white surfaces, warm gray separators, muted sage surroundings,
  deep green selection and primary actions. Dark: charcoal-green surfaces with
  lighter text and a lighter green accent. Tokens own exact color values.
- Typography: system sans, including PingFang SC / Microsoft YaHei. Body 14 px;
  labels 12 px; helper text 11–12 px; section headings 14–16 px; page headings
  20–24 px. Use 400–600 weight; reserve larger type for useful content.
- Spacing: 4, 8, 12, 16, 20, 24, 32, 40 and 48 px. Use alignment and separators
  to group fields. Content scrolls; the window header and action footer remain.
- Controls: 36 px default height, 8 px radius, stable 1 px border. Small 32 px,
  large/touch 44 px. Window radius 20 px, internal surface radius 12 px.
- Shadows: one restrained window shadow; no primary-button glow. Solid panels
  and inputs. The backdrop separates the window from the desktop.
- Color carries state: green for primary/selected/success, red for dangerous
  actions/errors, amber for warnings. Business-specific widget imagery may vary.
- Motion: subtle color/opacity transitions, approximately 140 ms. Respect reduced
  motion. Shared OverlayMotion retains responsibility for dialog transitions.

## Ownership

- Tokens/styles: `frontend/src/assets/design-system.css`; opt-in semantic aliases
  map into existing `--sd-color-*`, `--sd-component-*`, `--sd-shell-*` variables.
- Controls: `components/base/AppButton`, `AppIconButton`, `AppInput`, `AppSelect`,
  `AppSwitch`, `AppSegmentedControl`. Business components use their public props,
  slots and events. They do not target internal `.sd-*` control selectors.
- Windows: `AppModalShell` owns width/height presets, surface, header, close,
  backdrop, ARIA, focus trap, focus restoration and Escape. `ConfirmDialog` owns
  dangerous confirmation and safe initial focus. Do not add local overlays.
- Widgets: keep `WidgetRuntimeFrame`, `WidgetOpenedPanelHost`, size metadata and
  WidgetShellContract ownership. This pilot does not alter those shells.
- Business content: the panel owns field grouping, text, data, validation and
  business actions. Shared wrappers preserve native labels, password types,
  autocomplete and number conversion semantics.

## States and accessibility

All controls need default, hover, visible keyboard focus, pressed and disabled
states. Async actions expose aria-busy and disable repeated submission. Error
messages remain visible and are announced. Password fields stay password fields;
credentials must never appear in diagnostics or screenshots.

Use real labels and accessible names. Segmented buttons expose their selected
state. Escape affects the top dialog only; nested confirmation must not dismiss
the parent. Background interaction is blocked while a modal is open. Cancel is
the initial focus for destructive confirmation. Restore focus after close.

At narrow widths, form grids become one column and windows fit the viewport.
Long fields and blocked lists scroll within their content region; actions remain
reachable. Follow automatic and explicit light/dark theme settings.

## Acceptance

Verify shared control semantics, unchanged TAPD credential/save/restore behavior,
nested confirmation, close/focus behavior and computed styles in the browser.
Inspect light/dark desktop and compact mobile screenshots. Run targeted unit
tests, type checking and a frontend build. No live TAPD mutations are needed to
verify styling. Deployment requires frozen workspace and context identities,
candidate checks, exact data/mount reuse and a recoverable prior container.

The isolated design preview is a reference, not production implementation. The
remaining homepage/settings/widget migration happens in subsequent scoped steps.
