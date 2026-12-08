# Chromium sandbox seccomp profile

`chromium-seccomp.json` is based on the Microsoft Playwright Docker seccomp profile:
https://github.com/microsoft/playwright/blob/main/utils/docker/seccomp_profile.json

Retrieved 2026-12-08. SHA-256 of the unmodified reference:
`cc3e61cabda6bbc1e53e54d27ba4d55a9d3be829b6dd1a596f4a7b31b1cc7849`.

The reference permits user namespace creation (`clone`, `setns`, `unshare`) on top of its default-deny syscall policy. This project additionally permits `chroot`, required by the current Chromium zygote after entering its user namespace. Kernel capability checks still apply: the API container remains a non-root user with ALL capabilities dropped and no-new-privileges enabled. It does not receive CAP_SYS_ADMIN, privileged mode, or seccomp=unconfined.

Chromium's own sandbox stays enabled. Do not add `--no-sandbox` to fix a host that does not support user namespaces. If the kernel/AppArmor policy does not permit this sandbox, generation must fail closed with 503 until the operator provides a compatible environment.

The browser uses a fresh temporary profile, a nonfunctional egress proxy, disabled browser DNS/non-proxied UDP, and intercepted HTTP requests fulfilled by the guarded Go transport. It does not receive Admin cookies or API credentials. Only same-origin GET resources are accepted, at most 64 resources, 8 MiB per resource and 32 MiB total. Workers, frames and socket connections are blocked by an additional CSP. Compatibility is intentionally narrower than a user's normal browser session.

Upstream project license: Apache License 2.0, https://github.com/microsoft/playwright/blob/main/LICENSE.
