"""Offline tests using two previously rendered EduShorts diagnostic clips.
These are not an approval of the clips or a test of Remotion itself.
"""
import json, shutil, tempfile, sys
from pathlib import Path
from prepare_review import manifest, install, sha, probe
results=[]
def check(name,condition):
    if not condition: raise AssertionError(name)
    results.append({"test":name,"pass":True})
def reject(name,fn):
    try: fn()
    except (ValueError, KeyError, FileNotFoundError): check(name,True)
    else: raise AssertionError(name)

def run(a,b):
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp); cache=root/"cache"; cache.mkdir(); project=root/"remotion";project.mkdir()
        pkg={"dependencies":{"remotion":"4.0.550","@remotion/cli":"4.0.550"}}
        (project/"package.json").write_text(json.dumps(pkg))
        (project/"src").mkdir(); old=project/"src/index.ts"; old.write_text("// existing entrypoint untouched")
        for sid,src in (("scene-a",a),("scene-b",b)):
            shutil.copyfile(src, cache/(sid+".mp4"))
        data={s:{"sha256":sha(cache/(s+".mp4")),"frames":probe(cache/(s+".mp4"))[-1]} for s in ("scene-a","scene-b")}
        (cache/"manifest.json").write_text(json.dumps(data))
        before={p.name:(sha(p),p.stat().st_mtime_ns) for p in cache.iterdir()}
        m=manifest(cache,["scene-a","scene-b"])
        check("ordered frame-accurate timeline",m["clips"][0]["from"]==0 and m["clips"][1]["from"]==data["scene-a"]["frames"] and m["durationInFrames"]==sum(x["frames"] for x in data.values()))
        check("review only",m["productionApproved"] is False)
        one=install(cache,project,["scene-a","scene-b"])
        check("first install copies exactly two real clips",one["copied"]==2 and one["reused"]==0)
        media=project/"public/edushort-v368"
        copied={p.name:(sha(p),p.stat().st_mtime_ns) for p in media.iterdir()}
        two=install(cache,project,["scene-a","scene-b"])
        check("repeat reuses both and identical entry",two["copied"]==0 and two["reused"]==2 and one["entry"]==two["entry"])
        three=install(cache,project,["scene-b","scene-a"])
        check("resequence creates new entry, reuses media",three["copied"]==0 and three["reused"]==2 and three["entry"]!=one["entry"])
        check("media bytes and timestamps unchanged",copied=={p.name:(sha(p),p.stat().st_mtime_ns) for p in media.iterdir()})
        check("source cache untouched",before=={p.name:(sha(p),p.stat().st_mtime_ns) for p in cache.iterdir()})
        check("existing Remotion source untouched",old.read_text()=="// existing entrypoint untouched")
        reject("duplicate shot blocked",lambda:manifest(cache,["scene-a","scene-a"]))
        reject("path traversal blocked",lambda:manifest(cache,["../scene-a"]))
        reject("empty order blocked",lambda:manifest(cache,[]))
        reject("unknown shot blocked",lambda:manifest(cache,["not-real"]))
        bad=json.loads(json.dumps(data));bad["scene-a"]["frames"]+=1
        (cache/"manifest.json").write_text(json.dumps(bad))
        reject("wrong frame count blocked",lambda:manifest(cache,["scene-a"]))
        (cache/"manifest.json").write_text(json.dumps(data))
        (cache/"scene-a.mp4").write_bytes(b"corrupted")
        reject("tampered source blocked",lambda:manifest(cache,["scene-a"]))
        shutil.copyfile(a,cache/"scene-a.mp4")
        dest=media/(data["scene-a"]["sha256"]+".mp4");dest.write_bytes(b"corrupted")
        reject("tampered destination blocked",lambda:install(cache,project,["scene-a","scene-b"]))
        check("generator does not overwrite existing damaged asset",dest.read_bytes()==b"corrupted")
        check("source fps and dimensions preserved", (m["width"],m["height"],m["fps"])==probe(a)[:3])
    report={"productionApproved":False,"scope":"Offline bridge; two prior V3.41 silent diagnostic clips; no Remotion execution, no visual or physics approval","passed":len(results),"total":len(results),"tests":results,"sources":[a.name,b.name]}
    print(json.dumps(report,indent=2))

if __name__=="__main__":
    run(Path(sys.argv[1]),Path(sys.argv[2]))
