# IQAC Website

## Deploy on a VPS with Docker Compose

The Compose stack runs the production Next.js app and PostgreSQL. The database
is private to the Compose network and persisted in the `postgres_data` volume.
The app is bound to `127.0.0.1` so a reverse proxy on the VPS can route public
HTTPS traffic to it.

### First deployment

1. Install Docker Engine and the Docker Compose plugin on the VPS, then clone
   this repository.
2. Create the private environment file and set a strong database password:

   ```sh
   cp .env.example .env
   chmod 600 .env
   ```

   Set `PGPASSWORD` in `.env` to a strong generated value. Compose uses
   `PGUSER`, `PGPASSWORD`, and `PGDATABASE` to initialize PostgreSQL and connect
   the app. Leave `DATABASE_URL` empty; the app connects to the private Compose
   service named `db`. `APP_PORT` defaults to `3000`.
3. Start the production stack:

   ```sh
   docker compose up -d --build
   docker compose ps
   ```

4. Configure the VPS reverse proxy (for example, Nginx or Caddy) to forward
   your domain to `http://127.0.0.1:3000`, and enable HTTPS. Only expose ports
   `80` and `443` through the VPS firewall; do not expose the app or PostgreSQL
   ports publicly.

For Nginx, the proxy location should pass the original host and forwarded
protocol, for example:

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

### Operations

Deploy updates after pulling the latest code:

```sh
git pull
docker compose up -d --build --remove-orphans
docker compose ps
```

View application logs with `docker compose logs -f --tail=100 app`. Back up the
database to a file on the VPS with:

```sh
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > "iqac-cms-$(date +%F).sql"
```

`docker compose down` stops and removes containers but preserves the database
volume. The schema initialization script runs only when PostgreSQL creates a
new volume; the application also creates/updates its schema on startup.
Changing `PGUSER`, `PGPASSWORD`, or `PGDATABASE` does not update credentials in
an already-initialized database volume. Keep `.env` and database backups private.

The Docker build excludes local `.env` files; Compose supplies database
credentials to containers at runtime.
