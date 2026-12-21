# Third-party notices

This repository builds and tests the projects listed below. No upstream code is vendored in this repository: each project is cloned at its pinned commit when the Docker images are built. The images are built locally or in CI and are never published.

Each license text below is copied verbatim from the `LICENSE` file at the pinned commit. Moving a pin means updating this file (see "Moving an upstream pin" in `docs/setup-and-maintenance.md`).

## Conduit API (ASP.NET Core RealWorld example app)

- Repository: https://github.com/realworld-apps/aspnetcore-realworld-example-app
- Pinned commit: `0b3599256ed4acbf839f10d5cc265f09f942135e`
- License: MIT
- Use: Built into the `api` image (`docker/api/Dockerfile`, `API_COMMIT`).

License text (`LICENSE` at the pinned commit):

```text
MIT License

Copyright (c) 2019 Thinkster

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Conduit frontend (Angular RealWorld example app)

- Repository: https://github.com/realworld-apps/angular-realworld-example-app
- Pinned commit: `a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c`
- License: MIT
- Use: Built into the `frontend` image (`docker/frontend/Dockerfile`, `FRONTEND_COMMIT`).

License text (`LICENSE` at the pinned commit):

```text
MIT License

Copyright (c) 2023 Thinkster
Copyright (c) 2026 c4ffein

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

TRADEMARK NOTICE

The Angular logo (logo.png) is a trademark of Google LLC and is not covered by
this MIT License. It is used here solely to indicate that this project is built
with Angular. This project is not officially affiliated with or endorsed by
Google or the Angular team.
```

## RealWorld (theme and assets, a submodule of the frontend)

- Repository: https://github.com/realworld-apps/realworld
- Pinned commit: `4248dbe042138a357578c15a655a38c12abba353`
- License: MIT
- Use: Fetched as the `realworld` submodule of the frontend commit above and built into the `frontend` image.

License text (`LICENSE` at the pinned commit):

```text
MIT License

Copyright (c) 2021 Thinkster
Copyright (c) 2026 c4ffein

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

Note: Third-party framework logos in assets/media/frameworks-*.svg are NOT covered
by this license. See docs/non-included/LICENSES_LOGOS.md for their respective
licenses and attribution.
```
