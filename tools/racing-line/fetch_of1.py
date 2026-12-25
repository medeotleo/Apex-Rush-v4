#!/usr/bin/env python3
"""Scarica da OpenF1 (api.openf1.org) i giri veloci della qualifica di ogni circuito: giri, posizione x/y e (per il migliore) velocita'/freno.
Uso: python3 -I tools/racing-line/fetch_of1.py <cartella raw> [id,id,...]   -> <cartella raw>/<id>_meta.json, _loc0..2.json, _car0.json
(passo >= 2.7 s fra le richieste: limite dell'API gratuita; ~15 minuti per le 24 piste; serve poter raggiungere api.openf1.org)"""
import json, os, subprocess, sys, time
OUT = sys.argv[1] if len(sys.argv) > 1 else 'raw'
os.makedirs(OUT, exist_ok=True)
# id gioco -> (circuit_short_name, anno preferito, anno di riserva)
TR = {1: ('Melbourne', 2026, 2025), 2: ('Shanghai', 2026, 2025), 3: ('Suzuka', 2026, 2025), 4: ('Sakhir', 2025, 2024), 5: ('Jeddah', 2025, 2024),
      6: ('Miami', 2026, 2025), 7: ('Montreal', 2026, 2025), 8: ('Monte Carlo', 2026, 2025), 9: ('Catalunya', 2026, 2025), 10: ('Spielberg', 2026, 2025),
      11: ('Silverstone', 2026, 2025), 12: ('Spa-Francorchamps', 2026, 2025), 13: ('Hungaroring', 2026, 2025), 14: ('Zandvoort', 2026, 2025), 15: ('Monza', 2026, 2025),
      16: ('Madring', 2026, 2026), 17: ('Baku', 2026, 2025), 18: ('Singapore', 2026, 2025), 19: ('Austin', 2026, 2025), 20: ('Mexico City', 2026, 2025),
      21: ('Interlagos', 2026, 2025), 22: ('Las Vegas', 2026, 2025), 23: ('Lusail', 2026, 2025), 24: ('Yas Marina Circuit', 2026, 2025)}
last = [0.0]
def get(url, tries=5):
    for k in range(tries):
        dt = 2.7 - (time.time() - last[0])
        if dt > 0: time.sleep(dt)
        last[0] = time.time()
        r = subprocess.run(['curl', '-s', '-m', '60', '-g', '-w', '\n%{http_code}', url], capture_output=True, text=True)
        body, _, code = r.stdout.rpartition('\n')
        if code == '200':
            try: return json.loads(body)
            except Exception: pass
        if code in ('429', '503', '000', '502', '504'):
            time.sleep(8 * (k + 1)); continue
        if code == '404': return []          # nessun dato in quella finestra
        print('   http', code, url[:120], body[:120], flush=True); time.sleep(4)
    return None
def iso(s): return s.split('+')[0].rstrip('Z')
def addsec(s, sec):
    import datetime as D
    t = D.datetime.fromisoformat(iso(s)) + D.timedelta(seconds=sec)
    return t.isoformat(timespec='milliseconds')
def main():
    ids = [int(a) for a in sys.argv[2].split(',')] if len(sys.argv) > 2 else sorted(TR)
    B = 'https://api.openf1.org/v1/'
    for tid in ids:
        name, y1, y2 = TR[tid]
        if os.path.exists(f'{OUT}/{tid}_meta.json'): print(tid, 'gia fatto'); continue
        sess = None
        for y in (y1, y2):
            q = get(B + f'sessions?year={y}&session_name=Qualifying&circuit_short_name={name.replace(" ", "%20")}')
            q = [s for s in (q or []) if not s.get('is_cancelled')]
            if q: sess = q[0]; break
        if not sess: print(tid, name, 'NESSUNA SESSIONE'); continue
        sk = sess['session_key']
        laps = get(B + f'laps?session_key={sk}')
        if not laps: print(tid, name, 'nessun giro'); continue
        good = [l for l in laps if l.get('lap_duration') and l.get('date_start') and not l.get('is_pit_out_lap')]
        good.sort(key=lambda l: l['lap_duration'])
        best, seen = [], set()
        for l in good:                       # i 3 migliori di piloti diversi
            if l['driver_number'] in seen: continue
            seen.add(l['driver_number']); best.append(l)
            if len(best) == 3: break
        meta = {'id': tid, 'circuit': name, 'year': sess['year'], 'session_key': sk, 'date': sess['date_start'], 'laps': []}
        for j, l in enumerate(best):
            t0, t1 = iso(l['date_start']), addsec(l['date_start'], l['lap_duration'] + 1.0)
            loc = get(B + f'location?session_key={sk}&driver_number={l["driver_number"]}&date>={addsec(l["date_start"], -1.0)}&date<={t1}')
            ent = {'driver': l['driver_number'], 'lap': l['lap_number'], 'dur': l['lap_duration'], 'date_start': l['date_start'], 'n_loc': len(loc or [])}
            json.dump(loc, open(f'{OUT}/{tid}_loc{j}.json', 'w'))
            if j == 0:
                cd = get(B + f'car_data?session_key={sk}&driver_number={l["driver_number"]}&date>={addsec(l["date_start"], -1.0)}&date<={t1}')
                json.dump(cd, open(f'{OUT}/{tid}_car0.json', 'w')); ent['n_car'] = len(cd or [])
            meta['laps'].append(ent)
        json.dump(meta, open(f'{OUT}/{tid}_meta.json', 'w'), indent=1)
        print(tid, name, sess['year'], 'sk', sk, [(e['driver'], round(e['dur'], 3), e['n_loc']) for e in meta['laps']], flush=True)
main()
