"""Check a Resolve export: format, frame count, duplicate/black frames, sound level and sync against the reference mix. python verify_export.py export.mp4"""
import sys, subprocess, json, os, wave, numpy as np
FF = os.environ.get('FFMPEG_PATH', 'ffmpeg'); FP = os.environ.get('FFPROBE_PATH', 'ffprobe'); R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); v = sys.argv[1]
i = json.loads(subprocess.run([FP, '-v', 'error', '-count_packets', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_read_packets,bit_rate,channels,color_space,pix_fmt,start_time,duration', '-of', 'json', v], capture_output=True, text=True).stdout)
for s in i['streams']: print({k: s.get(k) for k in ('codec_name', 'width', 'height', 'r_frame_rate', 'nb_read_packets', 'bit_rate', 'channels', 'color_space', 'pix_fmt', 'duration')})
subprocess.run([sys.executable, os.path.join(R, 'scripts/check_clip.py'), v])
a = np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', v, '-vn', '-ac', '2', '-ar', '48000', '-f', 's16le', '-'], capture_output=True).stdout, '<i2').reshape(-1, 2) / 32768
w = wave.open(R + '/audio/REFERENCE_full_mix.wav'); r = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32768
n = min(len(a), len(r)); print('audio samples', len(a), 'reference', len(r), 'peak', np.abs(a).max().round(3))
for c, nm in ((0, 'L'), (1, 'R')):
    x, y = a[48000 * 20:48000 * 30, c], r[48000 * 20:48000 * 30, c]; L = 1 << 20; z = np.fft.irfft(np.fft.rfft(x, L) * np.conj(np.fft.rfft(y, L))); k = int(np.argmax(z)); k = k - L if k > L // 2 else k
    print(nm, 'lag samples', k, 'level vs reference dB', round(20 * np.log10(np.sqrt((x ** 2).mean() / (y ** 2).mean())), 2), 'corr', round(float(np.corrcoef(x, np.roll(y, k))[0, 1]), 4))
s = a[:n, 0] - a[:n, 1]; t = r[:n, 0] - r[:n, 1]; print('stereo width (side level) export/ref', round(float(np.sqrt((s ** 2).mean()) / np.sqrt((t ** 2).mean())), 3))
