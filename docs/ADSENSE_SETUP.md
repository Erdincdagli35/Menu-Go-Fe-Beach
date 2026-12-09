# Google AdSense integration

## Current test implementation

- The QR guest menu contains one responsive AdSense placement after the selected category's product list.
- The test branch displays a labelled preview placeholder only.
- Live ad delivery is disabled by default. No publisher ID or ad slot ID is stored in the repository.
- The component will not request the AdSense script unless it is explicitly enabled, valid publisher/slot IDs are supplied, and a consent signal is supplied.
- Staff, admin, kitchen, bar, cart and order flows do not contain ad placements.
- No backend or database changes are required for this first frontend-only step.

## Before enabling live ads

1. Create and verify an AdSense account and add an eligible website in the AdSense console.
2. Prefer a custom domain for the public menu. Do not assume the Railway-provided subdomain will be accepted; confirm site eligibility in the AdSense account.
3. Complete Google's site review and configure the required privacy/consent experience for the audiences and regions served.
4. Store the publisher ID and ad slot ID in deployment configuration, not in source control.
5. Wire the consent provider's positive consent signal to the component. Do not set consentGranted to true as a placeholder.
6. Enable live delivery only after approval and a production release decision.

## Test checklist

- Preview is visible on the QR menu in the test deployment.
- Preview is labelled as a test placeholder and is not clickable.
- No AdSense network script is requested while live delivery is disabled or consent is absent.
- Product listing, category navigation, cart, QR location validation and order submission remain unchanged.
- Check narrow mobile widths and desktop layout.
