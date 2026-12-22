#!/usr/bin/env bash
# OG Express tam kurulumu + Claude Code (Ubuntu). Önce kur.sh çalışmış olmalı. Tekrar çalıştırılabilir, verilere dokunmaz.
set -euo pipefail
trap 'echo; echo "KURULUM DURDU (satır $LINENO). Bu ekranın fotoğrafını Claude a at."' ERR
[ "$(id -u)" = 0 ] || { echo "root olarak çalıştır."; exit 1; }
[ -f /etc/caddy/og.caddy ] || { echo "Önce China Bazaar kurulumunu yap: bash kur.sh"; exit 1; }
ALAN=ogexpress.com.tr; KULL=og; UYG=ogapp; KOD=/srv/ogexpress; VERI=/var/lib/og-express; AYAR=/etc/og-express.env; NODE=/opt/node22
cd /
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
echo "1/6 Araçlar kuruluyor..."
apt-get update -qq; apt-get install -y -qq gh git curl xz-utils build-essential python3 openssl sudo >/dev/null
if ! "$NODE/bin/node" --version 2>/dev/null | grep -q '^v22\.'; then
  case "$(uname -m)" in x86_64) M=x64;; aarch64) M=arm64;; *) echo "Bu işlemci desteklenmiyor: $(uname -m)"; exit 1;; esac
  D=$(mktemp -d); cd "$D"; curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt -o ozet
  F=$(grep -o "node-v22[0-9.]*-linux-$M.tar.xz" ozet | head -1); curl -fsSL "https://nodejs.org/dist/latest-v22.x/$F" -o "$F"; grep " $F\$" ozet | sha256sum -c --quiet
  rm -rf "$NODE"; mkdir -p "$NODE"; tar xJf "$F" -C "$NODE" --strip-components=1; cd /; rm -rf "$D"
fi
id "$KULL" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$KULL"
id "$UYG" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$UYG"
grep -q "$NODE/bin" "/home/$KULL/.profile" 2>/dev/null || echo "export PATH=$NODE/bin:\$HOME/.local/bin:\$PATH" >> "/home/$KULL/.profile"
ben() { sudo -u "$KULL" -H env PATH="$NODE/bin:/home/$KULL/.local/bin:/usr/local/bin:/usr/bin:/bin" "$@"; }
echo "2/6 GitHub izni"
if ! ben gh auth status >/dev/null 2>&1; then
  echo; echo "Birazdan 8 harfli bir kod çıkacak. Kendi tarayıcında https://github.com/login/device adresini aç, kodu yaz, onayla."; echo
  ben gh auth login --hostname github.com --git-protocol https --web
fi
ben gh auth setup-git
echo "3/6 OG Express indiriliyor..."
if [ -d "$KOD/.git" ]; then echo "Kod zaten var, üstüne yazılmadı."; else install -d -o "$KULL" -g "$KULL" -m 755 "$KOD"; ben gh repo clone osmangulle944-ai/OGexpress "$KOD" -- --branch sunucu; fi
cd "$KOD"; ben npm ci --no-audit --no-fund --loglevel=error
echo "4/6 Ayarlar..."
install -d -o "$UYG" -g "$UYG" -m 700 "$VERI" "$VERI/uploads"
if [ ! -f "$AYAR" ]; then
  umask 077; cat > "$AYAR" <<S
NODE_ENV=production
PORT=3200
HOST=127.0.0.1
PUBLIC_URL=https://$ALAN
SITE_DOMAIN=$ALAN
SESSION_SECRET=$(openssl rand -hex 32)
DATA_ENCRYPTION_KEY=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -hex 32)
TRUST_PROXY=1
OGEXPRESS_DB_PATH=$VERI/store.sqlite
OGEXPRESS_SESSION_DB_PATH=$VERI/sessions.sqlite
UPLOAD_DIR=$VERI/uploads
S
  umask 022
fi
cat > /etc/systemd/system/og-express.service <<S
[Unit]
Description=OG Express
After=network.target
[Service]
User=$UYG
WorkingDirectory=$KOD
EnvironmentFile=$AYAR
ExecStart=$NODE/bin/node server.js
Restart=always
RestartSec=2
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ReadWritePaths=$VERI
UMask=0077
[Install]
WantedBy=multi-user.target
S
echo "$KULL ALL=(root) NOPASSWD: /usr/bin/systemctl restart og-express, /usr/bin/systemctl status og-express" > /etc/sudoers.d/og-express; chmod 440 /etc/sudoers.d/og-express; visudo -cqf /etc/sudoers.d/og-express
cat > /etc/systemd/system/og-express-yedek.service <<S
[Unit]
Description=OG Express gece yedegi
[Service]
Type=oneshot
User=$UYG
WorkingDirectory=$KOD
EnvironmentFile=$AYAR
ExecStart=$NODE/bin/node scripts/backup.js
UMask=0077
S
cat > /etc/systemd/system/og-express-yedek.timer <<S
[Timer]
OnCalendar=*-*-* 03:20
Persistent=true
[Install]
WantedBy=timers.target
S
systemctl daemon-reload; systemctl enable -q --now og-express-yedek.timer; systemctl enable -q og-express; systemctl restart og-express
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do curl -fsS -o /dev/null http://127.0.0.1:3200/healthz 2>/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:3200/healthz | grep -q ok || { journalctl -u og-express -n 15 --no-pager; exit 1; }
echo "5/6 Yayına alınıyor..."
cp /etc/caddy/og.caddy /etc/caddy/og.caddy.eski
cat > /etc/caddy/og.caddy <<S
www.$ALAN {
	redir https://$ALAN{uri} permanent
}
$ALAN {
	encode gzip
	request_body {
		max_size 40MB
	}
	reverse_proxy 127.0.0.1:3200 {
		header_up X-Forwarded-For {remote_host}
	}
}
S
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || { mv /etc/caddy/og.caddy.eski /etc/caddy/og.caddy; exit 1; }
systemctl reload caddy
echo "6/6 Claude Code kuruluyor..."
[ -x "/home/$KULL/.local/bin/claude" ] || ben bash -c 'curl -fsSL https://claude.ai/install.sh | bash' >/dev/null
echo; echo "OG EXPRESS TAMAM"
echo "Claude Code için:   su - $KULL    sonra:   cd /srv/ogexpress && claude"
echo "Yönetici bilgisi:   cat $VERI/ILK-ROOT-BILGILERI.txt   (kimseye gösterme)"
