# Deploying

The site is plain static files. GitHub Actions builds it and copies it to the
server over SSH; nginx (managed by CloudPanel) serves it.

## Review site: dev.sinduhub.com

Password-protected and noindex. `.github/workflows/deploy-review.yml` deploys it on
every push to `main`, or by hand from the Actions tab (**Deploy review site > Run workflow**).

Each run:

1. downloads the song CSV from the server (`~/data/songs.csv` for the deploy user,
   outside the web folder; the CSV is never committed),
2. runs the pipeline and builds the site with `SITE_URL=https://dev.sinduhub.com` and
   `SITE_STAGING=1` (robots.txt then disallows every crawler),
3. runs the built-page checks,
4. copies `site/dist/` to `~/htdocs/dev.sinduhub.com/` with `rsync --delete`
   (song images in `img/songs/` are left alone),
5. checks that the site asks for a password and sends `X-Robots-Tag: noindex`.

### Repository secrets

| Secret            | What it holds                                                    |
| ----------------- | ---------------------------------------------------------------- |
| `VPS_HOST`        | The server's IP address or host name                             |
| `VPS_USER`        | The CloudPanel site user for dev.sinduhub.com                    |
| `VPS_SSH_KEY`     | The private half of the deploy key (the public half is on the server) |
| `VPS_KNOWN_HOSTS` | The output of `ssh-keyscan <server IP>`                          |

Without them the workflow skips the deploy.

### Server setup

- A CloudPanel **Static HTML** site for `dev.sinduhub.com` with a Let's Encrypt certificate.
- Basic Auth turned on for the site.
- The lines in `nginx-review.conf` added to the site's vhost.
- The deploy public key added to the site user's SSH keys.
- The CSV uploaded to `~/data/songs.csv`.

To update the songs, upload a new CSV over it and run the workflow.
