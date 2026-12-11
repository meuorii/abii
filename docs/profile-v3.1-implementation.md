# Profile implementation

Profile V3.2.4 supersedes the previous Profile layouts. It retains PC2.2 (Personal Identity), AV1B.1 (Account Verification), PI2.2 (naturally spaced Personal Information), PS3.1 (static Password & Security), and PM1.1 (global editorial Change Password modal). Delete Account and its skeleton now belong to the right account stack.

## V3.2.4 balanced account grid

The hero retains its existing content, artwork, and 180/240/280px minimum heights. At 54rem of available workspace, Personal Identity and Account Verification share the left four columns. Personal Information, Password & Security, and Delete Account share the right eight columns. The two stacks align at the top and use natural card heights. From 38rem, the identity cards share an equal-width band above the management cards. Below 38rem, all five cards stack in the same reading order. The Delete Account warning wraps and its outline action moves below it when the card has less than 31rem of content width.

Identity uses the last server-confirmed name and saved photo, with initials for missing or failed images. The verification card uses `emailVerifiedAt` and the existing UTC membership date. Verified status pairs the success surface and icon with readable success text. Unverified status uses warning tokens and explicit copy. Missing or invalid membership data removes the date row and divider. The email field is explicitly read-only and the name is saved through the existing account endpoint.

Password & Security is a static card. Its outline button opens the existing editorial `Modal` with the standard Update mascot. The three password fields are vertically stacked. The global footer uses `ModalButtonContent` and a native submit button associated with the body form. The shared modal owns the portal, focus, scroll lock, animation, and busy-state dismissal rules. The Profile scroll root reserves its scrollbar gutter while a modal locks scrolling. Permitted dismissal clears values, errors, and independent visibility states. A pending request prevents dismissal and duplicate submission. Server rejection leaves the modal open for recovery. Success clears the form and retains the busy guard through session invalidation and the sign-in redirect.

The existing name, photo, password, and deletion endpoints, payloads, ownership checks, confirmations, and global feedback remain in use. Name and photo mutations broadcast the existing AppShell events after confirmation. Crop failure remains recoverable. Account deletion requires the exact word `DELETE` and retains its transaction and sign-out safeguards.

The full Profile skeleton displays while the hero artwork settles. Cards then use individual viewport-entry observers and the existing card preset, with delays up to 240ms. The skeleton shares the content-sized stacks and static Security card. The loaded page can expand for long values or errors and contract when photo actions or membership metadata are absent.

The approved white-on-`#F8769C` buttons and pink text on white are approximately 2.60:1. These pairings fall below WCAG AA text contrast thresholds. The verification labels convey status independently of the decorative icon color.

## Manual acceptance

- At **1440, 1024, 768, 390, and 320px**, check the two stacks, natural Personal Information spacing, Delete Account wrapping and action placement, and skeleton parity. Open and close both account modals and compare the underlying placement and scroll position. Check viewport-entry timing, artwork readiness, and reduced motion.
- Check a saved photo, initial fallback, broken image, verified and unverified email, and an absent membership date. Check name validation, successful save and AppShell synchronization.
- In an authorized test account, check photo selection, invalid files, crop editing and retry after failure, removal confirmation, and AppShell photo synchronization.
- Check the shared modal header and mascot, focus containment and restoration, Close, Cancel, Escape and backdrop dismissal, mobile scrolling, independent visibility and caret position, cleared drafts on reopening, native validation and Enter submission, server rejection and retry, pending lock, success toast, session invalidation, and sign-in redirection.
- Check that deletion requires exact `DELETE`, remains locked while pending, and shows appropriate feedback. Use a disposable account for end-to-end deletion acceptance.

Implementation validation uses source inspection, TypeScript, focused ESLint, and isolated Profile, crop, style, and skeleton tests. Browser, server, database, live mutation, and production execution are outside this handoff.
