#!/usr/bin/env python3
# The gate's inbox for the live board (dash/index.html, "Talk to me" and the answer buttons).
#   tools/dash_inbox.py --wait    block until the owner writes or answers on the board, print it, exit 0
#   tools/dash_inbox.py --peek    print what has not been read yet; exit 3 if nothing
# Run --wait as a background task and start it again after every message. The board's own private channel is used
# (Support/State/config/ntfy-dash-topic, never in the repo), apart from the team's phone chat, so that only the gate
# is woken. Replies of the gate carry the tag "robot" (tools/dash_say.sh) and are skipped here.
import sys, os, json, time, urllib.request
cfg = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Support', 'State', 'config')
topic = open(os.path.join(cfg, 'ntfy-dash-topic')).read().strip(); cur_f = os.path.join(cfg, 'ntfy-dash-cursor')
mode = sys.argv[1] if len(sys.argv) > 1 else '--wait'; n = 0
while True:
    since = open(cur_f).read().strip() if os.path.exists(cur_f) else 'all'
    url = f'https://ntfy.sh/{topic}/json?since={since}' + ('&poll=1' if mode == '--peek' else '')
    try:
        with urllib.request.urlopen(url, timeout=None if mode == '--wait' else 20) as r:
            for line in r:
                try: m = json.loads(line)
                except ValueError: continue
                if m.get('event') != 'message': continue
                open(cur_f, 'w').write(m['id'])
                if 'robot' in (m.get('tags') or []): continue
                print('BOARD MESSAGE [%s]: %s' % (time.strftime('%H:%M', time.localtime(m.get('time', time.time()))), m.get('message', '')), flush=True); n += 1
                if mode == '--wait': break
    except Exception:
        pass
    if n or mode == '--peek': break
    time.sleep(10)                                                         # reconnect quietly after sleep or a Wi-Fi drop
sys.exit(0 if n else 3)
