# Deploying

The site is plain static files. GitHub Actions builds it and copies it to the
server over SSH; nginx (managed by CloudPanel) serves it. Cloudflare sits in
front of both sites (SSL/TLS mode Full (strict)).

| Site                     | Workflow            | Site user       | Web root                     | Search engines       |
| ------------------------ | ------------------- | --------------- | ---------------------------- | -------------------- |
| https://sinduhub.com     | `deploy-prod.yml`   | `PROD_VPS_USER` | `~/htdocs/sinduhub.com/`     | Indexed              |
| https://dev.sinduhub.com | `deploy-review.yml` | `VPS_USER`      | `~/htdocs/dev.sinduhub.com/` | Password and noindex |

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

| Secret            | What it holds                                                         |
| ----------------- | --------------------------------------------------------------------- |
| `VPS_HOST`        | The server's IP address or host name                                  |
| `VPS_USER`        | The CloudPanel site user for dev.sinduhub.com                         |
| `VPS_SSH_KEY`     | The private half of the deploy key (the public half is on the server) |
| `VPS_KNOWN_HOSTS` | The output of `ssh-keyscan <server IP>`                               |

Without them the workflow skips the deploy.

### Server setup

- A CloudPanel **Static HTML** site for `dev.sinduhub.com` with a Let's Encrypt certificate.
- Basic Auth turned on for the site.
- The lines in `nginx-review.conf` added to the site's vhost.
- The deploy public key added to the site user's SSH keys.
- The CSV uploaded to `~/data/songs.csv`.

To update the songs, upload a new CSV over it and run the workflow.

## Live site: sinduhub.com

Public and indexable. `.github/workflows/deploy-prod.yml` deploys it by hand from the
Actions tab (**Deploy live site > Run workflow**) and once a day at 00:30 UTC
(06:00 in Sri Lanka). It does not run on push: changes merged to `main` reach the
live site at the next daily run, or when the workflow is run by hand.

The daily run is what releases the waves in `data/waves.json`: a wave counts as
released when the site is built on or after its `release` date (UTC). Its songs
then lose `noindex` and join the song sitemap.

Each run:

1. downloads the song CSV from the server (`~/data/songs.csv` for the live site user),
2. runs the pipeline and builds the site with `SITE_URL=https://sinduhub.com` and no
   `SITE_STAGING` (robots.txt allows crawlers and lists `sitemap-index.xml`),
3. runs the built-page checks,
4. copies `site/dist/` to `~/htdocs/sinduhub.com/` with `rsync --delete`
   (song images in `img/songs/` are left alone),
5. checks that the home page answers 200 with no `X-Robots-Tag: noindex`, that
   robots.txt lists the sitemap, and that the home page canonical is
   `https://sinduhub.com/`.

### Repository secrets

| Secret             | What it holds                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `VPS_HOST`         | The server's IP address (shared with the review site). Use the IP: Cloudflare does not pass SSH for proxied host names |
| `VPS_KNOWN_HOSTS`  | The output of `ssh-keyscan <server IP>` (shared with the review site)                                                  |
| `PROD_VPS_USER`    | The CloudPanel site user for sinduhub.com                                                                              |
| `PROD_VPS_SSH_KEY` | The private half of the live site's deploy key                                                                         |

Without them the workflow skips the deploy.

### Server setup

- A CloudPanel **Static HTML** site for `sinduhub.com`. Its default vhost already
  redirects `www.sinduhub.com` to `https://sinduhub.com`.
- A Cloudflare Origin Certificate for `sinduhub.com` and `*.sinduhub.com`, imported
  in the site's SSL/TLS tab.
- `error_page 404 /404.html;` in the vhost. No Basic Auth and no `X-Robots-Tag` line.
- The deploy public key in the site user's `~/.ssh/authorized_keys`.
- The CSV at `~/data/songs.csv` and the song images in `~/htdocs/sinduhub.com/img/songs/`.

To update the songs, upload a new CSV over it and run the workflow. The review
site has its own copy of the CSV and the images.
