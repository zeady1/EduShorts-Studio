"""Opt-in Windows smoke: use only already installed Remotion 4.0.550.
Requires Python 3.12, ffmpeg/ffprobe + Node on PATH. Writes QA JSON, not a final video.
Run only if eligible for Remotion free license. Remotion may download its own browser.
"""
import argparse, json, subprocess, tempfile, shutil
from pathlib import Path
from prepare_review import install, probe, sha

def run(args, cwd=None, timeout=600):
    return subprocess.run([str(a) for a in args], cwd=cwd, check=True, timeout=timeout,
                          capture_output=True)

def main(project, report):
    project=project.resolve()
    cli_dir=project/"node_modules/@remotion/cli"
    cli_info=json.loads((cli_dir/"package.json").read_text(encoding="utf-8"))
    if cli_info["version"]!="4.0.550":
        raise ValueError("Expected local audited Remotion CLI 4.0.550")
    bins=cli_info["bin"]; cli=(cli_dir/(bins["remotion"] if isinstance(bins,dict) else bins)).resolve()
    if cli_dir.resolve() not in cli.parents or not cli.is_file():
        raise ValueError("Unexpected CLI entry")
    results={"productionApproved":False,"scope":"Local synthetic-color end-to-end Remotion smoke, not character/physics QA"}
    with tempfile.TemporaryDirectory(prefix="edushort-v368-") as tmp:
        tmp=Path(tmp);cache=tmp/"cache";cache.mkdir()
        shots=["smoke-red","smoke-blue"]
        manifest={}
        for sid,color in zip(shots,["red","blue"]):
            p=cache/(sid+".mp4")
            run(["ffmpeg","-hide_banner","-loglevel","error","-f","lavfi","-i",f"color=c={color}:s=320x568:r=24:d=1","-c:v","libx264","-pix_fmt","yuv420p","-threads","1","-an",p])
            manifest[sid]={"sha256":sha(p),"frames":24}
        (cache/"manifest.json").write_text(json.dumps(manifest))
        entry=install(cache,project,shots)
        output=tmp/"local-smoke.mp4"
        proc=run(["node",cli,"render",entry["entry"],"EduShortsReview",output,
                  "--concurrency=1","--is-production=false","--license-key=free-license"],cwd=project)
        results["renderExitCode"]=proc.returncode
        results["videoMetadataPass"]=probe(output)==(320,568,24,48)
        # Exact composition interval proof for all frames, tolerant of H.264 color conversion.
        raw=run(["ffmpeg","-v","error","-threads","1","-i",output,"-vf","scale=1:1:flags=area","-pix_fmt","rgb24","-f","rawvideo","-"]).stdout
        colors=[tuple(raw[i:i+3]) for i in range(0,len(raw),3)]
        red=lambda c: c[0]>180 and c[1]<70 and c[2]<70
        blue=lambda c: c[2]>180 and c[0]<70 and c[1]<70
        results["allFramesCorrectOrder"]=len(colors)==48 and all(map(red,colors[:24])) and all(map(blue,colors[24:]))
        results["pass"]=results["videoMetadataPass"] and results["allFramesCorrectOrder"]
        results["entry"]=entry["entry"]
    with report.open("x",encoding="utf-8") as f: json.dump(results,f,indent=2)
    print(json.dumps(results,indent=2))
    return 0 if results["pass"] else 1

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project",required=True,type=Path)
    p.add_argument("--report",required=True,type=Path)
    a=p.parse_args()
    if a.report.exists(): raise SystemExit("Report already exists; choose another name")
    raise SystemExit(main(a.project,a.report))
