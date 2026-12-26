# Lab 13 · ShopEase Docker deployment and CI/CD report

**26 December 2026** · Full Stack Development

We deployed ShopEase locally using Docker Desktop and Docker Compose. The store is available at [127.0.0.1:3000](http://127.0.0.1:3000) while Docker is running. Both containers passed their health checks and all nine automated tests passed. We also prepared a GitHub Actions pipeline for local deployment on an Intel Mac. Registry publication and automated deployment require a successful GitHub Actions run.

## 1. How the store runs

```text
Browser on the host
       │  HTTP on 127.0.0.1:3000
       ▼
app  · shopease:local
       NestJS serves the React bundle, HTML pages and REST API
       │  PostgreSQL connection to db:5432 over the Compose network
       ▼
db   · postgres:16-alpine
       │  /var/lib/postgresql/data
       ▼
       shopease_pgdata  (persistent Docker volume)
```

The browser loads the pages and calls the API on the same origin. We changed [the server startup code](src/main.ts) to accept a host setting. Inside Docker, NestJS listens on all container interfaces so Docker can forward requests. Compose publishes port 3000 only on the laptop’s loopback interface. PostgreSQL has no published host port.

Compose starts the database first and waits for `pg_isready`. On startup, NestJS creates the tables and inserts the initial catalog once using its migration record. The application health check requests `/products`, exercising both HTTP and a database query. We used a new Docker volume, leaving the existing local PostgreSQL installation and its data untouched.

## 2. How we built the image

The [Dockerfile](Dockerfile) uses four stages so that one build supports testing and deployment.

| Stage | Work performed |
| --- | --- |
| Build | Start from Node.js 22 on Debian slim. Install locked dependencies with `npm ci`, bundle React and CSS with esbuild, then compile NestJS with TypeScript. |
| Test | Keep development tools and run the Node test suite against PostgreSQL. |
| Production dependencies | Remove development dependencies with `npm prune --omit=dev`. |
| Runtime | Copy production modules, compiled server, generated assets and HTML into a fresh Node image. Run `node dist/main.js` as the unprivileged node user. |

The [build context rules](.dockerignore) exclude local credentials, host dependencies and previous build output. We generated a separate password in the Git-ignored `.env.docker` file and supplied it at runtime through [Compose](compose.yaml). Keep that file private. Changing the file alone does not change a password in an initialized PostgreSQL volume.

## 3. Reproduce the deployment

Run these commands from `LabTasks/Lab13/ShopEase` with Docker and Compose running. The smoke check uses Node.js 22 or newer on the host.

```bash
test -f .env.docker || (umask 077 && echo "SHOP_DB_PASSWORD=$(openssl rand -hex 32)" > .env.docker)
docker compose --env-file .env.docker config -q
docker compose --env-file .env.docker up -d --build --wait
docker compose --env-file .env.docker ps
node scripts/smoke.js
```

To repeat the tests, use a separate Compose project. The cleanup command deletes only that temporary project’s volume.

```bash
docker compose -p shopease-lab13-test --env-file .env.docker run --build --rm test
docker compose -p shopease-lab13-test --env-file .env.docker --profile test down -v
```

## 4. Results observed on the local deployment

| Check | Evidence |
| --- | --- |
| Container readiness | Both `shopease-app-1` and `shopease-db-1` reached healthy status. |
| Runtime privileges | The application reported UID 1000 and user `node`. |
| Automated tests | 9 passed, 0 failed, 0 skipped. Coverage included API validation, guest cart changes, login errors, checkout drafts and order confirmation. |
| Live HTTP checks | The home page referenced the JavaScript bundle. Both JavaScript and CSS returned nonempty responses. The catalog returned 8 products. |
| Data persistence | We recreated both containers with `up -d --force-recreate --wait`. The PostgreSQL cluster ID remained `7723579858709467170` and the store still returned 8 products. |

The cluster ID confirms that PostgreSQL reused the existing data directory. Counting eight products alone would also be consistent with a newly seeded database.

## 5. Continuous integration and deployment

The [GitHub Actions workflow](../../../.github/workflows/shopease.yml) lives at the repository root. Changes to this lab or its workflow trigger checks on pull requests and pushes to main. A manual run is also available.

1. **Verify.** A GitHub-hosted Ubuntu runner validates Compose, runs the tests with temporary PostgreSQL, builds the runtime image and starts the store. The [smoke test](scripts/smoke.js) checks the homepage, assets and products. Failure blocks publication. The runner removes the test stack and volume after the run.
2. **Publish.** For successful main-branch releases, the runner saves the tested image as an artifact. A separate job loads it, tags it with the Git commit SHA and pushes it to GitHub Container Registry. It passes the registry digest to deployment so the server pulls the exact image tested.
3. **Deploy.** A self-hosted macOS x64 runner on the Mac runs the [deployment script](scripts/deploy.sh). It keeps a local tag for the previous application image, pulls the new digest, starts Compose and checks readiness and live HTTP responses. Deployments run one at a time.
4. **Recover.** If startup or the smoke check fails and a previous image exists, the script restores it and repeats verification. The job reports a failure so the release can be investigated. A first deployment has no fallback image. Application rollback leaves the database unchanged, so schema changes must remain compatible or have a separate recovery plan.

### Requirements for the first remote release

- Commit the lab changes and root workflow together. Enable Actions and allow the publish job to write packages in GitHub Container Registry.
- Register a dedicated macOS x64 runner with Docker and Compose on the deployment host. Assign the custom label `shopease` and restrict runner access to trusted deployment workflows.
- Create the GitHub environment `production`, restrict it to main and set its secret `SHOP_DB_PASSWORD` to a stable database password. Use the existing database password when reusing a volume.
- Push to main or manually run the workflow on main. Check the verify, publish and deploy jobs. The server serves the store on loopback. For public access, configure a domain and an HTTPS reverse proxy on that host.

## 6. Routine operation

Use `docker compose --env-file .env.docker logs --tail 80 app db` to diagnose startup problems. Stop the store with `docker compose --env-file .env.docker down` and repeat the startup command to resume. **Adding `-v` to the store’s shutdown command deletes its database volume.** Keep independent database backups before deploying schema changes.
