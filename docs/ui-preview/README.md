# UI preview gallery
Real renders of the production build (Playwright + headless Chromium). The backend is not reachable from CI-less review, so API calls were fulfilled with fixture JSON by `capture.js`; the Angular app and CSS are the real ones.
Each file is `<surface>-<viewport>.png`; viewports: mobile 390x844, tablet 768x1024, laptop 1440x900, wide 1920x1080. Full-page unless named `-viewport`.
