"""Build the layered Resolve timeline through the Resolve AI Bridge (standard bridge operations only).
Resumable: looks at what is already on the timeline and only adds what is missing. Never deletes.
  python assemble.py <timeline name> [video|audio|finish|check ...]
Run with ~/.resolve-ai-bridge/.venv/Scripts/python.exe and PYTHONPATH=~/.resolve-ai-bridge"""
import sys, os, json, time, glob
from bridge import transport as T, lua_transport as LT, operations as OPS
class Ops(OPS.ResolveOperations):                            # add_track in the bridge has no format option and makes mono tracks; ask Resolve for stereo and read it back
    def _op_add_track(self, p):
        t = self._timeline(); ok = t.AddTrack('audio', 'stereo'); n = int(t.GetTrackCount('audio')); sub = t.GetTrackSubType('audio', n)
        if not ok or sub != 'stereo': raise OPS.OperationError('stereo track refused: %r %r' % (ok, sub))
        return {'audio_tracks': n, 'format': sub}
    def _op_set_clip_color(self, p):                         # whole track at once; the bridge's own version re-scans the full timeline for every clip
        t = self._timeline(); it = t.GetItemListInTrack(p['track_type'], p['track_index']) or []; ok = [bool(x.SetClipColor(p['color'])) for x in it]
        return {'track': (p['track_type'], p['track_index']), 'clips': len(it), 'coloured': sum(ok)}
LT.ResolveOperations = Ops
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); NAME = sys.argv[1]; STEPS = sys.argv[2:] or ['video', 'audio', 'finish', 'check']
D = json.load(open(R + '/data/segments.json')); TM = json.load(open(R + '/data/timing.json'))
def op(o, timeout=60, **p): r, _ = T.call(o, p, timeout=timeout); return r
VT = [('earth', '3D Earth', 'Navy'), ('route', 'Route line', 'Orange'), ('clouds', 'Clouds', 'Teal'), ('vehicle', 'Vehicles', 'Yellow'), ('fx', 'Vignette', 'Purple'), ('labels', 'City names', 'Pink'), ('hud', 'KM counter', 'Green')]
MUS = [('music/MUSIC_1_Drums', 'Music drums'), ('music/MUSIC_2_Bass', 'Music bass'), ('music/MUSIC_3_Pads', 'Music pads'), ('music/MUSIC_4_Pluck', 'Music pluck'), ('music/MUSIC_5_Lead', 'Music lead'), ('SFX_1_Dive_Build_Finale', 'Big hits')]
plan = []                                                    # (file, track type, track, start, length in frames)
for i, (l, _, _) in enumerate(VT):
    for n, a, b in D['SL' if l == 'labels' else 'S']: plan.append((f'{R}/layers/{l}/{l.upper()}_{n}.mov', 'video', i + 1, a, b - a))
for i, (m, _) in enumerate(MUS): plan.append((f'{R}/audio/{m}.wav', 'audio', i + 1, 0, TM['frames']))
for g in TM['legs']:
    n = f"{g['i'] + 1:02d}"; plan.append((glob.glob(f'{R}/audio/vehicle/VEH_{n}_*.wav')[0], 'audio', 7, g['f0'], g['f1'] - g['f0'])); plan.append((glob.glob(f'{R}/audio/arrival/HIT_{n}_*.wav')[0], 'audio', 8, g['f1'] - 30, 60))
ov = lambda: op('timeline_overview', timeout=500, max_items=2000)
base = os.path.basename
if __name__ == '__main__':
    pi = op('project_info'); assert pi['resolution_width'] == 1080 and pi['frame_rate'] == 60, pi
    tl = op('list_timelines'); names = [t['name'] for t in tl['timelines']]
    if NAME not in names:
        print(op('create_timeline', name=NAME)); [print(op('add_track')) for _ in range(7)]
    elif pi['timeline'] != NAME: print(op('open_timeline', name=NAME))
    o = ov(); json.dump(o, open(R + '/data/overview.json', 'w'), indent=1); print({k: v for k, v in o.items() if k not in ('clips', 'tracks', 'markers')})
    want = [p for p in plan if p[1] in STEPS]; miss = [p for p in want if not os.path.exists(p[0])]; print('planned', len(want), 'files not rendered yet', len(miss)); want = [p for p in want if p not in miss]
    if want:
        # by path: Resolve reuses a clip that is already in the Media Pool, and the bridge skips its slow search of the whole pool
        have = {(x['name'], x['track_type'], x['track_index']) for x in o['clips']}; S0 = o['start_frame']; t = time.time(); n = 0
        for f, ty, tr, at, ln in want:
            if (base(f), ty, tr) in have: continue
            op('append_media', paths=[f], track_index=tr, record_frame=S0 + at, media_type=1 if ty == 'video' else 2); n += 1
            if n % 25 == 0: print(n, 'clips', round(time.time() - t), 's', flush=True)
        print('placed', n)
    if 'finish' in STEPS:
        for i, (_, n, _) in enumerate(VT): op('set_track_name', track_type='video', track_index=i + 1, name=n)
        for i, n in enumerate([m[1] for m in MUS] + ['Vehicle sounds', 'Arrival hits']): op('set_track_name', track_type='audio', track_index=i + 1, name=n)
        mk = {int(float(k)) for k in ov()['markers']}
        for a, n, c in [(0, 'Space dive', 'Cream')] + [(g['f1'], f"{g['i'] + 1:02d} {g['to']}", 'Blue') for g in TM['legs']] + [(4350, 'Finale: names + totals', 'Cream')]:
            if a not in mk: op('add_marker', frame=a, name=n, color=c)
        for i, (_, _, c) in enumerate(VT): print(op('set_clip_color', timeout=300, track_type='video', track_index=i + 1, color=c))
        for i, c in enumerate(['Violet'] * 5 + ['Chocolate', 'Lime', 'Apricot']): print(op('set_clip_color', timeout=300, track_type='audio', track_index=i + 1, color=c))
        op('save_project')
    if 'check' in STEPS:
        o = ov(); S0 = o['start_frame']; json.dump(o, open(R + '/data/overview.json', 'w'), indent=1); idx = {(x['name'], x['track_type'], x['track_index']): x for x in o['clips']}; bad = 0
        for f, ty, tr, at, ln in plan:
            x = idx.get((base(f), ty, tr)); s = x and x['start'] - S0; d = x and x['end'] - x['start']
            if not x or s != at or d != ln: bad += 1; print('BAD', base(f), ty, tr, 'want', at, ln, 'got', s, d) if bad < 15 else None
        print('checked', len(plan), 'bad', bad, 'on timeline', len(o['clips']))
