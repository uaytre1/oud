#!/usr/bin/env python3
"""Samples the memory of a Chromium's renderer processes every few ms (UP_MEMORY_PEAK, 2026-12-18, Builder 9).

The measure is the process's PHYSICAL FOOTPRINT (proc_pid_rusage ri_phys_footprint): what macOS and iOS count against a
process (compressed pages included), not only what is resident. Resident size (RSS) is written too, to compare with the
earlier measures (tools/lab/ui-tests/upload-phone-cost.cjs used RSS).
usage: footprint-sampler.py <browser pid> <out.tsv> [interval ms, default 100]
Writes one line per sample: epoch ms, the largest renderer's footprint MiB, its RSS MiB, its pid, all processes' footprint MiB.
Stops when the browser process is gone.
"""
import ctypes, os, subprocess, sys, time

lib = ctypes.CDLL('/usr/lib/libproc.dylib')
lib.proc_pid_rusage.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_void_p]
BUF = ctypes.create_string_buffer(512)


def usage(pid):
    """(footprint MiB, resident MiB) of one process, or None."""
    if lib.proc_pid_rusage(pid, 2, BUF) != 0:   # RUSAGE_INFO_V2
        return None
    words = ctypes.cast(ctypes.addressof(BUF) + 16, ctypes.POINTER(ctypes.c_uint64))   # after the 16-byte uuid
    return words[7] / 1048576.0, words[6] / 1048576.0   # ri_phys_footprint, ri_resident_size


def family(root):
    """root and its descendants, with whether each is a renderer."""
    rows = subprocess.run(['ps', '-A', '-o', 'pid=,ppid=,args='], capture_output=True, text=True).stdout.splitlines()
    kids, info = {root}, {}
    parsed = []
    for line in rows:
        p = line.strip().split(None, 2)
        if len(p) >= 2:
            parsed.append((int(p[0]), int(p[1]), p[2] if len(p) > 2 else ''))
    grew = True
    while grew:
        grew = False
        for pid, ppid, _ in parsed:
            if pid not in kids and ppid in kids:
                kids.add(pid)
                grew = True
    for pid, _, args in parsed:
        if pid in kids:
            info[pid] = '--type=renderer' in args
    return info


def main():
    root, out = int(sys.argv[1]), sys.argv[2]
    every = (int(sys.argv[3]) if len(sys.argv) > 3 else 100) / 1000.0
    fam, refreshed = family(root), time.time()
    with open(out, 'w') as f:
        while True:
            now = time.time()
            if now - refreshed > 1.0:
                fam, refreshed = family(root), now
            if root not in fam:
                break
            best, allf = (0.0, 0.0, 0), 0.0
            for pid, renderer in fam.items():
                u = usage(pid)
                if not u:
                    continue
                allf += u[0]
                if renderer and u[0] > best[0]:
                    best = (u[0], u[1], pid)
            f.write('%d\t%.1f\t%.1f\t%d\t%.1f\n' % (int(now * 1000), best[0], best[1], best[2], allf))
            f.flush()
            time.sleep(max(0.0, every - (time.time() - now)))


if __name__ == '__main__':
    main()
