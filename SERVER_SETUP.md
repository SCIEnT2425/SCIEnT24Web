# Automatic deployment from GitHub: one-time server setup

This guide is for the **CSG staff member** who runs the SCIEnT website server. You follow it **once**, with the site team present (in person or on a call) to guide you. The site team has no access to the server, so you run every server command yourself. Afterwards the server checks the website's GitHub repository twice a day, at 06:00 and 18:00. If the site team has pushed a change, the server downloads it and redeploys the site by itself, so there are no more FTP uploads or manual `deploy_script.sh` runs.

**How it works.** A systemd timer runs `scripts/autodeploy.sh` at 06:00 and 18:00, server time. The script runs `git fetch`, and if there is a new commit on `main`, it runs `bash deploy_script.sh`, the same script you run today.

- The server only makes **outbound** connections to github.com. GitHub never connects to the server, and no ports are opened.
- The database and the secret files (`server/.env`, `./.env`) are not touched.
- If a build fails, the previous version of the site stays online.

Time needed: about 15 minutes, plus one site rebuild of about 5–10 minutes.

---

## 0. Before you start

You need:

- A shell on the server with **sudo** (or root).
- The server's current SCIEnT folder, the one where you run `bash deploy_script.sh` today. Below it's called `/home/USER/scient`. Use the real path.
- Optionally, a **status token** from the site team (see step 3). The website's GitHub repository is public, so the server needs no key or GitHub account to download it.
- The server must be able to reach `github.com`. It already reaches Docker Hub and npm, so this normally works.

Every command below is run **as root**. Start with:

```bash
sudo -i
```

Then set two variables. Replace the `APP_DIR` value with the real path; `REPO_URL` is already correct. Every later command uses them, so keep the same terminal open:

```bash
APP_DIR=/home/USER/scient                       # the existing SCIEnT folder
REPO_URL=https://github.com/SCIEnT2425/SCIEnT24Web.git
```

## 1. Check prerequisites

```bash
git --version || yum install -y git        # Ubuntu/Debian: apt-get install -y git
systemctl --version | head -1
docker compose version
ls "$APP_DIR/server/.env" "$APP_DIR/deploy_script.sh"
git ls-remote "$REPO_URL" main             # can the server reach the repository?
```

All five should print something without an error. The last one prints a long commit ID followed by `refs/heads/main`; if it doesn't, see [Troubleshooting](#7-troubleshooting). `server/.env` holds the site's passwords and must exist.

## 2. Replace the folder with a git copy (data is kept)

This clones the repository next to the current folder, copies the secret files into the clone, and swaps the two folders. The old folder is kept as a backup.

**The database is not affected.** It lives in the Docker volume `scient_db-data`, which is tied to the project name rather than the folder, and the running containers keep serving the site during the swap.

```bash
cd "$(dirname "$APP_DIR")"
git clone "$REPO_URL" scient.new

# Secrets and local settings are not in GitHub: copy them over
cp -p "$APP_DIR/server/.env" scient.new/server/.env
[ -f "$APP_DIR/.env" ] && cp -p "$APP_DIR/.env" scient.new/.env

mv "$APP_DIR" "$APP_DIR.pre-git"      # backup of the old FTP folder
mv scient.new "$APP_DIR"
chmod +x "$APP_DIR/deploy_script.sh" "$APP_DIR/scripts/autodeploy.sh"
```

## 3. (Optional, recommended) Save the GitHub status token

With this token, the server shows the result of each deploy on GitHub as a ✅ or ❌ next to the commit. The site team can't log in to the server, so this is their only way to see whether a deploy worked. The token can **only** set these status marks. It has no other access.

Skip this step if the site team didn't give you a token.

```bash
mkdir -p "$APP_DIR/.autodeploy" && chmod 700 "$APP_DIR/.autodeploy"
read -rsp "Paste the token and press Enter: " T && echo "$T" > "$APP_DIR/.autodeploy/github_token" && unset T && echo
chmod 600 "$APP_DIR/.autodeploy/github_token"
```

## 4. Install the timer

```bash
cat > /etc/systemd/system/scient-autodeploy.service <<EOF
[Unit]
Description=SCIEnT website: deploy new commits from GitHub
Wants=network-online.target
After=network-online.target docker.service

[Service]
Type=oneshot
ExecStart=/bin/bash $APP_DIR/scripts/autodeploy.sh
TimeoutStartSec=30min
Nice=5
EOF

cat > /etc/systemd/system/scient-autodeploy.timer <<'EOF'
[Unit]
Description=SCIEnT website: check GitHub for changes twice a day

[Timer]
OnCalendar=*-*-* 06:00:00
OnCalendar=*-*-* 18:00:00
Persistent=true

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now scient-autodeploy.timer

timedatectl | grep "Time zone"                  # 06:00 and 18:00 are in this time zone
systemctl list-timers scient-autodeploy.timer   # NEXT should show the coming 06:00 or 18:00
```

`Persistent=true` means that if the server was off at a scheduled time, it checks soon after it starts again. To use other times, change the two `OnCalendar` lines, then run `systemctl daemon-reload` and `systemctl restart scient-autodeploy.timer`.

(The first block uses `<<EOF` without quotes on purpose, so that `$APP_DIR` is replaced by the real path.)

## 5. First deploy and check

Don't wait for the next scheduled check. Start the first deploy by hand while the site team is still with you. It rebuilds the site from the GitHub copy:

```bash
systemctl start --no-block scient-autodeploy.service
journalctl -u scient-autodeploy -f          # Ctrl+C to stop watching
```

You should see `deploying <commit>: ...` and, after a few minutes, `deploy of <commit> succeeded`. The full output of `deploy_script.sh` is in:

```bash
less "$APP_DIR/.autodeploy/logs/latest"
```

Then open `http://SERVER_IP:4020/` in a browser and check that the site and the admin login work.

**That's it.** Tell the site team that the setup is done. Once you've confirmed that everything works for a few days, you can delete the backup folder:

```bash
rm -rf "$APP_DIR.pre-git"
```

---

## 6. Day-to-day commands (only if needed)

| What | Command |
|---|---|
| Is auto-deploy running? | `systemctl status scient-autodeploy.timer` |
| Recent auto-deploy activity | `journalctl -u scient-autodeploy --since today` |
| Output of the last deploy | `less $APP_DIR/.autodeploy/logs/latest` |
| Next scheduled check | `systemctl list-timers scient-autodeploy.timer` |
| Check GitHub now (urgent change, don't wait for 06:00/18:00) | `systemctl start scient-autodeploy.service` |
| Redeploy now (even with no new commit) | `bash $APP_DIR/scripts/autodeploy.sh --force` |
| Pause auto-deploy | `systemctl stop scient-autodeploy.timer` |
| Resume auto-deploy | `systemctl start scient-autodeploy.timer` |
| Turn it off permanently | `systemctl disable --now scient-autodeploy.timer` |
| Site containers and logs | `cd $APP_DIR && docker compose ps` / `docker compose logs -f backend` |

Notes:

- **Don't edit files in `$APP_DIR` by hand.** Every deploy resets the folder to what is on GitHub, so local edits are lost. Changes go through GitHub. The two exceptions are `server/.env` and `./.env`, which are never overwritten. Edit `server/.env` there when a password or key changes, then run the `--force` command above.
- If a deploy fails, the server **doesn't retry the same commit** at the next check. It waits for a new push. Run `--force` to retry by hand, for example after fixing `server/.env`.
- Backups work as before (see `DEPLOY.md` → Backups).

## 7. Troubleshooting

| Symptom | Fix |
|---|---|
| `git ls-remote` or `git clone` hangs, or says `Connection timed out` or `Could not resolve host` | The server can't reach `github.com` on port 443. If campus traffic goes through an HTTP proxy, run `git config --system http.proxy http://PROXY_HOST:PROXY_PORT`. Otherwise ask the network team to allow `github.com:443`. |
| Git asks for a username, or says `Repository not found` | Check `REPO_URL` for typos. If it's correct, ask the site team whether the repository is still public. |
| `git fetch failed` in the journal | Same causes as the first two rows. The server tries again at the next scheduled check. Once the problem is fixed, run `systemctl start scient-autodeploy.service` to check right away. |
| `deploy ... FAILED` | The reason is on the last `[FAIL]` line of `$APP_DIR/.autodeploy/logs/latest`. The old site keeps running. These are the same failures and fixes as with a manual `deploy_script.sh` run (see `DEPLOY.md`). |
| Nothing happens after a push | Changes are only picked up at 06:00 and 18:00. If a check has passed since the push, look at `systemctl status scient-autodeploy.timer`, which should be `active (waiting)`, and `journalctl -u scient-autodeploy -n 50`. |
| Need to go back to the old FTP folder | `systemctl disable --now scient-autodeploy.timer`, swap the folders back with `mv`, then run `bash deploy_script.sh` in it. |

---

## For the site team (not CSG)

You can't log in to the server, so the server's administrator at CSG runs all of steps 0–5 while you guide them. Do items 1 and 2 before the session.

1. Push this project, including `scripts/autodeploy.sh`, to the `main` branch of `https://github.com/SCIEnT2425/SCIEnT24Web`. Keep the repository **public**: the server downloads it without a key, so making it private stops deployment.
2. (Recommended) Create the status token. Go to GitHub → your avatar → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. Under **Repository access → Only select repositories**, pick this repository. Under **Permissions → Repository permissions → Commit statuses**, choose **Read and write**. Nothing else is needed. Give the token to CSG privately; it's used in step 3. If the repository belongs to an organization, the organization may need to approve the token.
3. After setup, **changes on `main` go live after the next check, at 06:00 or 18:00**, plus a few minutes for the build. All pushes since the last check are deployed together. For an urgent fix, ask CSG to run `systemctl start scient-autodeploy.service`. If a deploy fails, your fix also waits for the next check unless CSG does this. Check the result next to the commit on GitHub: ✅ means "Live on the college server", ❌ comes with the failure reason.
4. Never commit `server/.env` or other secrets. They stay only on the server, and `.gitignore` already excludes them. If you change `server/.env` locally, ask CSG to update the server's copy.
5. Consider protecting `main` (Settings → Branches) so that only reviewed changes get deployed.
