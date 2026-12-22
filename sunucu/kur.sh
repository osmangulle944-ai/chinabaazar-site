#!/usr/bin/env bash
# China Bazaar kurulumu (Ubuntu). Tekrar çalıştırılırsa yalnız program güncellenir, ürünlere dokunmaz.
set -euo pipefail
trap 'echo; echo "KURULUM DURDU (satır $LINENO). Bu ekranın fotoğrafını Claude a at."' ERR
[ "$(id -u)" = 0 ] || { echo "root olarak çalıştır."; exit 1; }
. /etc/os-release; [ "$ID" = ubuntu ] || { echo "Bu kurulum Ubuntu için. Sunucuda $ID var."; exit 1; }
ALAN=chinabaazar.com; OGALAN=ogexpress.com.tr; OG=/opt/og-express; EV=/opt/china-bazaar; VERI=/var/lib/china-bazaar
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
echo "1/5 Program paketleri kuruluyor, birkaç dakika sürebilir..."
apt-get update -qq
apt-get install -y -qq nodejs curl ca-certificates ufw fail2ban unattended-upgrades >/dev/null
if ! systemctl is-active -q caddy && ss -ltnH '( sport = :80 or sport = :443 )' | grep -q .; then echo "80 ya da 443 kapısını başka bir program kullanıyor:"; ss -ltnp '( sport = :80 or sport = :443 )'; exit 1; fi
apt-get install -y -qq caddy >/dev/null
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || { echo "Node sürümü eski: $(node --version)"; exit 1; }
echo "2/5 Site indiriliyor..."
T=$(mktemp -d); curl -fsSL --retry 3 https://codeload.github.com/osmangulle944-ai/chinabaazar-site/tar.gz/refs/heads/gh-pages | tar xz -C "$T" --strip-components=1
[ -f "$T/sunucu/sunucu.js" ] && [ -f "$T/index.html" ]
rm -rf "$EV.eski"; if [ -d "$EV" ]; then mv "$EV" "$EV.eski"; fi; mv "$T" "$EV"; chown -R root:root "$EV"; chmod -R a+rX,go-w "$EV"
id china-bazaar >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin china-bazaar
install -d -o china-bazaar -g china-bazaar -m 700 "$VERI"
O=$(mktemp -d); curl -fsSL --retry 3 https://codeload.github.com/osmangulle944-ai/ogexpress-site/tar.gz/refs/heads/main | tar xz -C "$O" --strip-components=1
[ -f "$O/index.html" ]; rm -rf "$O/CNAME" "$O/.nojekyll" "$OG"; mv "$O" "$OG"; chown -R root:root "$OG"; chmod -R a+rX,go-w "$OG"
echo "3/5 Mağaza başlatılıyor..."
cat > /etc/systemd/system/china-bazaar.service <<S
[Unit]
Description=China Bazaar
After=network.target
[Service]
User=china-bazaar
Environment=NODE_ENV=production PORT=3100 CB_SITE=$EV CB_VERI=$VERI
ExecStart=/usr/bin/node $EV/sunucu/sunucu.js
Restart=always
RestartSec=2
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
CapabilityBoundingSet=
UMask=0077
ReadWritePaths=$VERI
[Install]
WantedBy=multi-user.target
S
systemctl daemon-reload; systemctl enable -q china-bazaar; systemctl restart china-bazaar
echo "4/5 Güvenli bağlantı ayarlanıyor..."
# OG Express'in kendisi kurulduysa (og-kur.sh) onun ayarı korunur
[ -f /etc/caddy/og.caddy ] || cat > /etc/caddy/og.caddy <<S
www.$OGALAN {
	redir https://$OGALAN{uri} permanent
}
$OGALAN {
	root * $OG
	encode gzip
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		X-Frame-Options DENY
		Referrer-Policy strict-origin-when-cross-origin
	}
	try_files {path} {path}.html {path}/index.html
	file_server
	handle_errors {
		rewrite * /404.html
		file_server
	}
}
S
cat > /etc/caddy/Caddyfile <<S
www.$ALAN {
	redir https://$ALAN{uri} permanent
}
$ALAN {
	encode gzip
	request_body {
		max_size 62MB
	}
	reverse_proxy 127.0.0.1:3100 {
		header_up X-Forwarded-For {remote_host}
	}
}
import /etc/caddy/og.caddy
S
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; systemctl enable -q caddy; systemctl restart caddy
ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw --force enable >/dev/null; systemctl enable -q --now fail2ban
echo "5/5 Deneniyor..."
for i in 1 2 3 4 5 6 7 8 9 10; do curl -s -o /dev/null http://127.0.0.1:3100/ && break; sleep 1; done
D=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3100/); [ "$D" = 200 ] || [ "$D" = 503 ] # 503: mağaza kapalı (dönen dünya)
echo; echo "KURULUM TAMAM"; echo "Sunucu adresi: $(curl -4fsS -m 8 https://api.ipify.org || hostname -I | cut -d' ' -f1)"
