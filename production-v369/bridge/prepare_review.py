"""Read-only V3.65 scene-cache -> silent Remotion review entrypoint.
No physics changes, cloud calls, installs, audio, or production approval.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, tempfile
from fractions import Fraction
from pathlib import Path

VERSION = "3.68-remotion-review-evaluation"
ID = re.compile(r"[A-Za-z0-9_-]{1,80}")
SHA = re.compile(r"[a-f0-9]{64}")

def sha(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def probe(p):
    raw = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-of", "json", str(p)],
                         capture_output=True, text=True, check=True, timeout=120)
    streams = json.loads(raw.stdout)["streams"]
    if len(streams) != 1 or streams[0]["codec_type"] != "video":
        raise ValueError(f"{p.name}: only one silent video stream allowed")
    s = streams[0]
    fps = Fraction(s["avg_frame_rate"])
    if fps.denominator != 1 or fps not in (12, 15, 24, 25, 30, 50, 60) or fps != Fraction(s["r_frame_rate"]):
        raise ValueError(f"{p.name}: unsupported or inconsistent frame rate")
    n = int(s["nb_read_frames"])
    duration = Fraction(s["duration_ts"]) * Fraction(s["time_base"])
    if abs(duration - n / fps) > Fraction(1, 1000):
        raise ValueError(f"{p.name}: inconsistent duration and frame count")
    if not 0 < n or s["width"] % 2 or s["height"] % 2:
        raise ValueError(f"{p.name}: invalid media dimensions or frames")
    return s["width"], s["height"], int(fps), n

def manifest(cache, shots):
    cache = cache.resolve()
    data = json.loads((cache / "manifest.json").read_text(encoding="utf-8-sig"))
    if not shots or len(set(shots)) != len(shots):
        raise ValueError("Choose a non-empty explicit order with unique shot IDs")
    offset = 0
    common = None
    clips = []
    for sid in shots:
        if not ID.fullmatch(sid):
            raise ValueError("Invalid shot ID")
        item = data[sid]
        p = cache / (sid + ".mp4")
        if p.is_symlink() or not p.is_file():
            raise ValueError(f"{sid}: missing or symlink clip")
        digest = item["sha256"]
        if not SHA.fullmatch(digest) or sha(p) != digest:
            raise ValueError(f"{sid}: cache SHA-256 mismatch")
        w, h, fps, n = probe(p)
        if n != item["frames"]:
            raise ValueError(f"{sid}: cache frame count mismatch")
        if common is None:
            common = w, h, fps
        if common != (w, h, fps):
            raise ValueError("Mixed resolution or FPS: no automatic scaling or retiming")
        clips.append({"id":sid, "sha256": digest, "from": offset, "durationInFrames":n,
                      "src":f"edushort-v368/{digest}.mp4"})
        offset += n
    w,h,fps = common
    result = {"version": VERSION, "productionApproved":False, "width":w, "height":h,
              "fps":fps, "durationInFrames":offset, "clips":clips}
    return result

def install(cache, project, shots):
    cache, project = cache.resolve(), project.resolve()
    info = json.loads((project / "package.json").read_text(encoding="utf-8-sig"))
    deps = info.get("dependencies", {})
    if deps.get("remotion") != "4.0.550" or deps.get("@remotion/cli") != "4.0.550":
        raise ValueError("Expected audited Remotion 4.0.550 project")
    if cache == project or cache in project.parents or project in cache.parents:
        raise ValueError("Cache must be outside the independent Remotion project")
    data = manifest(cache, shots)
    json_data = json.dumps(data, indent=2, ensure_ascii=True) + "\n"
    batch_id = hashlib.sha256(json_data.encode()).hexdigest()[:20]
    src_base = project / "src" / "edushort-v368"
    public = project / "public" / "edushort-v368"
    for p in (project / "src", project / "public", src_base, public):
        if p.is_symlink():
            raise ValueError(f"Unexpected symlink: {p}")
    dest = src_base / batch_id
    template = Path(__file__).with_name("Review.tsx").read_text(encoding="utf-8")
    timeline = "export const timeline = " + json_data.strip() + " as const;\n"
    if dest.exists():
        if (dest.is_symlink() or (dest/"index.tsx").read_text(encoding="utf-8") != template
            or (dest/"timeline.ts").read_text(encoding="utf-8") != timeline
            or (dest/"timeline.json").read_text(encoding="utf-8") != json_data):
            raise ValueError("Existing batch differs; refusing overwrite")
    # Preflight all existing assets before writing anything.
    for clip in data["clips"]:
        p = public / (clip["sha256"]+".mp4")
        if p.is_symlink() or (p.exists() and sha(p) != clip["sha256"]):
            raise ValueError("Existing content-addressed asset differs; refusing overwrite")
    public.mkdir(parents=True, exist_ok=True)
    copied = reused = 0
    for clip in data["clips"]:
        dst = public / (clip["sha256"]+".mp4")
        if dst.exists():
            reused += 1
            continue
        with tempfile.TemporaryDirectory(dir=public) as tmp:
            stage = Path(tmp)/"clip.mp4"
            shutil.copyfile(cache/(clip["id"]+".mp4"), stage)
            if sha(stage) != clip["sha256"]:
                raise ValueError("Source changed during copy")
            # Exclusive create: never overwrite a previously copied asset.
            with stage.open("rb") as src, dst.open("xb") as out:
                shutil.copyfileobj(src,out)
        copied += 1
    src_base.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        dest.mkdir()
        for name, content in (("index.tsx", template), ("timeline.ts", timeline), ("timeline.json", json_data)):
            with (dest/name).open("x",encoding="utf-8",newline="\n") as f:
                f.write(content)
    entry = dest.relative_to(project).as_posix()+"/index.tsx"
    return {"entry":entry, "composition":"EduShortsReview", "copied":copied,"reused":reused,
            "productionApproved":False, "durationInFrames":data["durationInFrames"],
            "fps":data["fps"], "studio":f"npx.cmd --no-install remotion studio {entry}",
            "render":f"npx.cmd --no-install remotion render {entry} EduShortsReview out/REVIEW-{batch_id}.mp4 --concurrency=1 --is-production=false --license-key=free-license"}

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cache", type=Path, required=True)
    ap.add_argument("--project", type=Path, required=True)
    ap.add_argument("--shots", nargs="+", required=True)
    a=ap.parse_args()
    print(json.dumps(install(a.cache,a.project,a.shots),indent=2))
