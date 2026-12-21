# Deploying the central server (cloud in India)

The server, the dashboard and the database run as one Docker Compose stack on a single
Linux VM. Caddy provides HTTPS automatically. Kiosk data stays in India if the VM and its
disks are in an Indian region, which keeps you in line with the DPDP Act's expectations.

## 1. Get a VM in India

Any provider works. You need a VM with **2 vCPU, 4 GB RAM and 40 GB disk** running
Ubuntu 24.04 LTS, in an Indian region. For example:

- AWS: Mumbai (ap-south-1) or Hyderabad (ap-south-2)
- Azure: Central India (Pune)
- Google Cloud: Mumbai (asia-south1) or Delhi (asia-south2)
- Indian providers: E2E Networks, Yotta, CtrlS

Open ports **80 and 443** in the firewall, and keep SSH (22) limited to your office IP.
Point a domain or subdomain (e.g. `kiosk.brb.org.in`) at the VM's public IP with an A record.

## 2. Install Docker and start the stack

```bash
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
sudo git clone https://github.com/ihubInv/brb-kiosk /opt/brb-kiosk
cd /opt/brb-kiosk/deploy
sudo cp .env.example .env
sudo nano .env        # set DOMAIN, DB_PASSWORD, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
sudo docker compose up -d --build
```

Open `https://<your domain>` and sign in with ADMIN_EMAIL / ADMIN_PASSWORD. Then remove
ADMIN_PASSWORD from `.env` (it is only used to create the first admin).

## 3. Connect each kiosk

1. Dashboard → **Kiosks** → **Register a kiosk**.
2. Download the `kiosk-config.json` it shows (shown only once).
3. On the kiosk, save it as `~/.config/BRB Nutrition Kiosk/kiosk-config.json`
   (for a dev run with `npm run dev`, the folder is `~/.config/brb-kiosk/`), then restart the app.

The kiosk syncs 30 seconds after start and every 5 minutes while online. It uploads
anonymous sessions, and downloads new content when you publish it. It keeps working
fully offline in between.

## 4. Backups and updates

```bash
sudo crontab -e    # add:  15 2 * * * cd /opt/brb-kiosk/deploy && ./backup.sh
```

To update: `cd /opt/brb-kiosk && sudo git pull && cd deploy && sudo docker compose up -d --build`.

## Trying it locally without Docker

```bash
# PostgreSQL 16 running locally, with an empty database "brb"
cd server && npm install
DATABASE_URL=postgres://postgres@localhost/brb JWT_SECRET=$(openssl rand -hex 32) \
  ADMIN_EMAIL=you@example.org ADMIN_PASSWORD='a-long-password' npm start
cd ../dashboard && npm install && npm run dev     # http://localhost:5173
# Optional: synthetic demo data so the charts have something to show
cd ../server && node scripts/demo-data.js http://localhost:8080 you@example.org 'a-long-password'
```
