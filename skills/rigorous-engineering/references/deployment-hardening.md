# Deployment Hardening

Question 3, *who can call this?*, continues after the code is merged. These are layers: each one limits the damage when another fails, and none replaces the signature and permission checks in the application.

## 1. IP allowlist at the network edge

- **Where:** enforce it in the cloud firewall, host firewall, reverse proxy, or CDN — in front of the application, so blocked traffic never reaches it.
- **What:** admin panels, databases, SSH, internal APIs, and webhook URLs whose provider publishes its addresses.
- **Keep the signature check.** Provider addresses change and allowlists go stale. The allowlist reduces noise; the signature proves the sender.
- **Behind a CDN or proxy, the connecting address is the proxy's.** Filter at the CDN, and let the origin accept traffic only from the CDN.
- **Never trust `X-Forwarded-For` from an unknown sender.** Anyone can write that header. Accept it only from your own proxy's address.
- **Publish nothing you don't need.** Bind internal ports to `127.0.0.1`, or keep them on a private container network.

## 2. Rootless containers

Two different settings. Use both:

| Setting | Protects against |
|---|---|
| **Rootless engine** — the Docker or Podman service runs as an ordinary user | A container escape becoming root on the host |
| **Non-root process** — `USER nonroot` in the image | A compromised application acting as root inside the container |

- **⚠️ Rootless Docker hides the client address by default.** With `docker run -p`, the application can see an internal address for every visitor, which breaks allowlists, rate limits, and audit logs inside the container. Enforce the allowlist outside the container, or follow Docker's rootless guide to turn on source IP propagation, then **test it from two different addresses**.
- **Ports below 1024 fail by default.** Publish a high port and put the proxy in front of it.
- **With a regular (rootful) engine, published ports bypass `ufw`.** Do not assume a host firewall rule covers them; check from outside.

## 3. Distroless or minimal images

- **Build in one stage, run in another.** Compilers, package managers, and dev dependencies stay in the build stage.
- **Use the `nonroot` tag, and name the distribution** (`gcr.io/distroless/static-debian13:nonroot`) so a base upgrade is a choice.
- **There is no shell.** Write `ENTRYPOINT` and health checks in exec form (`["/app"]`). Use the `debug` tag to investigate, never in production.
- **Not every runtime has an official image.** The distroless project publishes Node.js, Java, Python, and bases for compiled languages, but not PHP. There, use a minimal image with a non-root user instead of forcing it.

```dockerfile
FROM golang:1.26 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /app .

FROM gcr.io/distroless/static-debian13:nonroot
COPY --from=build /app /app
ENTRYPOINT ["/app"]
```

## 4. Runtime limits

Add these unless the application proves it needs more: `read_only: true`, `cap_drop: [ALL]`, `security_opt: ["no-new-privileges:true"]`, memory and PID limits. Never mount the Docker socket into an application container, and never bake secrets into an image layer.

## Prove it

1. From an address outside the allowlist: the request is refused.
2. From an allowed address with a wrong signature: the request is refused.
3. In the running container: the process is not root, and writing outside its data directory fails.
4. In the application log: the client address is the real one.

State anything you could not test from the current environment as an unverified boundary.
