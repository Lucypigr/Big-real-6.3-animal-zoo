"""Content-addressed animal builds. A failed batch never promotes its outputs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re

import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
os.chdir(root)
blender = ["blender", "-b", "-t", "2", "--python-exit-code", "1", "-P"]
cache = Path("docs/build-inputs.json")
lods = ("near", "mid", "far")

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def entries():
    fixed = {"灣鱷":"river","異齒龍":"sail","錦鯉":"koi"}
    for name,key in fixed.items():
        yield name,key,("koi" if key=="koi" else "river"),{}
    from crocodilians import profiles as lowland
    yield from lowland()
    from cyprinids import profiles as carp
    for name,p in carp().items():yield name,p["asset"],"koi",p
    foxes=json.loads(Path("src/foxes.json").read_text())
    coats=json.loads(Path("tools/fox/profiles.json").read_text())
    if foxes["version"]!=1 or {p["asset"] for p in foxes["species"].values()}!=set(coats):
        raise ValueError("Unmatched fox master")
    for name,p in foxes["species"].items():
        key=p["asset"]
        profile=coats[key]
        for field in ("bulk","ruff","cheek","ear","muzzle","brush","ankle","cadence"):
            lo,hi=(-.035,.035) if field=="cadence" else (.5,1.42)
            if type(profile.get(field)) not in (float,int) or not lo<=profile[field]<=hi:
                raise ValueError(f"Invalid {key} {field}")
        yield name,key,"fox",dict(profile,winter=p["winter"])
    cats=json.loads(Path("src/felids.json").read_text())
    bodies=json.loads(Path("tools/felids.json").read_text())
    if cats["version"]!=1 or set(bodies)!={p["asset"] for p in cats["species"].values()}:
        raise ValueError("Unmatched felid master")
    for name,p in cats["species"].items():
        key=p["asset"]
        body=bodies[key]
        for field,lo,hi in [("bulk",.93,1.31),("ruff",.89,1.35),("cheek",.91,1.25),("ear",.49,.64),("muzzle",.51,.69),
                            ("tail",2.15,2.58),("ankle",1.06,1.74),("cadence",-.032,.032),("curl",.13,.32)]:
            if type(body.get(field)) not in (float,int) or not lo<=body[field]<=hi:raise ValueError(f"Invalid {key} {field}")
        if body.get("pattern") in ("solid","cloud"):
            for field,lo,hi in [("tuck",0,.14),("brush",.9,2),("guard",.55,2),("brake",.02,.13)]:
                if type(body.get(field)) not in (float,int) or not lo<=body[field]<=hi:raise ValueError(f"Invalid {key} {field}")
        if body.get("pattern") not in ("stripe","rosette","plain","solid","cloud") or len(body["coat"])!=3 or not all(.012<v<.89 for v in body["coat"]):
            raise ValueError("Invalid felid markings")
        if type(p.get("gallop")) not in (float,int) or not 2.5<=p["gallop"]<=3.25:
            raise ValueError(f"Invalid {key} gallop stride")
        yield name,key,"felid",dict(body,gallop=p["gallop"])
    bears=json.loads(Path("src/bears.json").read_text())
    shapes=json.loads(Path("tools/bears.json").read_text())
    if bears["version"]!=1 or set(shapes)!={p["asset"] for p in bears["species"].values()}:raise ValueError("Unmatched bear master")
    for name,p in bears["species"].items():
        key=p["asset"]
        shape=shapes[key]
        for field,lo,hi in [("bulk",.84,1.11),("hump",.01,.255),("forehead",0,.14),("ear",.71,1.33),("muzzle",1.469,1.628),("neck",.84,1.19),("paw",.861,1.16),("claw",.037,.104),("guard",.032,.093),("step",.14,.33)]:
            if type(shape.get(field)) not in (float,int) or not lo<=shape[field]<=hi:raise ValueError(f"Invalid {key} {field}")
        if len(shape["coat"])!=3 or not all(.01<v<.72 for v in shape["coat"]):raise ValueError("Invalid bear coat")
        yield name,key,"bear",dict(p,**shape)
    primates=json.loads(Path("src/primates.json").read_text())
    apes=json.loads(Path("tools/primates.json").read_text())
    if primates["version"]!=1 or set(apes)!={p["asset"] for p in primates["species"].values()}:raise ValueError("Unmatched primate master")
    for name,p in primates["species"].items():
        key=p["asset"]
        shape=apes[key]
        for k,lo,hi in [("bulk",.911,1.151),("ruff",.06,.215),("ear",.82,1.11),("muzzle",1.304,1.409),("step",.14,.266),("paw",.91,1.11),("guard",.048,.159),("tail",.338,2.21)]:
            if not lo<=shape[k]<=hi:raise ValueError(f"Invalid {key} {k}")
        for k in ["coat","face"]:
            if len(shape[k])!=3 or not all(.01<v<.72 for v in shape[k]):raise ValueError("Invalid primate pigment")
        yield name,key,"primate",dict(p,**shape)
    from sauropods import profiles as sauropods
    for name,p in sauropods():yield name,p["asset"],"sauropod",p
    elephants=json.loads(Path("src/elephants.json").read_text())
    profiles=json.loads(Path("tools/elephants.json").read_text())
    if elephants["version"]!=1 or set(profiles)!={p["asset"] for p in elephants["species"].values()}:raise ValueError("Unmatched proboscidean master")
    for name,p in elephants["species"].items():
        key=p["asset"]
        shape=profiles[key]
        for field,lo,hi in [("bulk",.91,1.11),("hump",-.13,.454),("dome",0,.34),("ear",.398,1.21),("tusk",.681,2.32),("rake",.122,1.29),("paw",.852,1.21),("step",.17,.33),("wool",0,.24)]:
            if type(shape.get(field)) not in (float,int) or not lo<=shape[field]<=hi:raise ValueError(f"Invalid {key} {field}")
        if len(shape["coat"])!=3 or not all(.01<v<.74 for v in shape["coat"]):raise ValueError("Invalid elephant coat")
        if not all(type(shape.get(k)) is int and 3<=shape[k]<=5 for k in ["fore","hind"]):raise ValueError("Invalid elephant nails")
        yield name,key,"elephant",dict(p,**shape)
    from permian import stock
    yield from stock()
    herd=json.loads(Path("src/equids.json").read_text())
    zebras=json.loads(Path("tools/equid/zebras.json").read_text())
    if herd["version"]!=1 or {v["asset"] for v in herd["species"].values()}!=set(zebras)|{"takhi"}:
        raise ValueError("Unmatched equid master")
    for name,model in herd["species"].items():
        key=model["asset"]
        yield name,key,"equid",zebras.get(key,{})
    from percids import profiles
    for name,p in profiles().items():yield name,p["asset"],"percid",p
    for title,family in [("salmonids","school"),("raptors","aviary")]:
        for name,p in json.loads(Path(f"src/{title}.json").read_text()).items():
            yield name,p["asset"],family,p

    from skates import profiles as skates
    for name,p in skates().items():yield name,p["asset"],"skate",p
    from catsharks import profiles as sharks
    for name,p in sharks().items():yield name,p["asset"],"catshark",p

    oxen=json.loads(Path("src/bovids.json").read_text())
    shapes=json.loads(Path("tools/bovids.json").read_text())
    if oxen["version"]!=1 or set(shapes)!={p["asset"] for p in oxen["species"].values()}:raise ValueError("Unmatched bovid master")
    for name,p in oxen["species"].items():
        key=p["asset"]
        yield name,key,"bovid",shapes[key]
    deer=json.loads(Path("src/cervids.json").read_text())
    shapes=json.loads(Path("tools/cervids.json").read_text())
    if deer["version"]!=1 or set(shapes)!={p["asset"] for p in deer["species"].values()}:raise ValueError("Unmatched cervid master")
    for name,p in deer["species"].items():
        key=p["asset"]
        yield name,key,"cervid",shapes[key]

    from cetaceans import profiles as pods
    for name,p in pods():yield name,p["asset"],"cetacean",p
    from mosasaurs import profiles as scullers
    for name,p in scullers():yield name,p["asset"],"mosasaur",p
    from plesiosaurs import profiles as paddles
    for name,p in paddles():yield name,p["asset"],"plesiosaur",p
    from ichthyosaurs import profiles as marine
    for name,p in marine():yield name,p["asset"],"ichthyosaur",p

    from pterosaurs import profiles as cliff
    for name,p in cliff():yield name,p["asset"],"pterosaur",p
    from terrapins import profiles as shells
    for name,p in shells():yield name,p["asset"],"terrapin",p
    from hadrosaurs import profiles as bills
    for name,p in bills():yield name,p["asset"],"hadrosaur",p
    from ankylosaurs import profiles as clubs
    for name,p in clubs():yield name,p["asset"],"ankylosaur",p
    from stegosaurs import profiles as plates
    for name,p in plates():yield name,p["asset"],"stegosaur",p
    from ceratopsians import profiles as crowns
    for name,p in crowns():yield name,p["asset"],"ceratopsian",p
    from dromaeosaurs import profiles as runners
    for name,p in runners():yield name,p["asset"],"dromaeosaur",p

def output(key,lod):
    return key+("" if lod=="near" else "-"+lod)+".glb"

def plan():
    families = {
        "dromaeosaur":["dromaeosaurs.py","dromaeosaur.py","pennon.py"],
        "sauropod":["sauropod.py","sauropods.py","pebble.py"],
        "elephant":["elephant.py"],
        "primate":["primate.py","dun.py"],
        "bear":["bear.py","dun.py"],
        "hadrosaur":["hadrosaur.py","hadrosaurs.py","pebble.py"],
        "ankylosaur":["ankylosaur.py","ankylosaurs.py","pebble.py"],
        "stegosaur":["stegosaur.py","stegosaurs.py","pebble.py"],
        "ceratopsian":["ceratopsians.py","ceratopsian.py","pebble.py"],
        "terrapin":["terrapins.py","terrapin.py","scute.py"],
        "pterosaur":["pterosaurs.py","pterosaur.py","patagium.py"],
        "cetacean":["cetaceans.py","cetacean.py"],
        "mosasaur":["mosasaurs.py","mosasaur.py","pelagic.py"],
        "plesiosaur":["plesiosaurs.py","plesiosaur.py","pelagic.py"],
        "ichthyosaur":["ichthyosaurs.py","ichthyosaur.py","pelagic.py"],
        "bovid":["equid.py","equid.mjs","rig-library.mjs","bovid.py","dun.py",
                 *sorted(p.relative_to("tools").as_posix() for p in Path("tools/equid").glob("*.glb"))],
        "cervid":["equid.py","equid.mjs","rig-library.mjs","cervid.py","dun.py","deercoat.py",
                 *sorted(p.relative_to("tools").as_posix() for p in Path("tools/equid").glob("*.glb"))],
        "skate":["skate.py","skates.py"],
        "catshark":["catsharks.py","catshark.py","denticle.py"],
        "felid":["fox.mjs","felid.py","rig-library.mjs","dun.py",
                 *sorted(p.relative_to("tools").as_posix() for p in Path("tools/fox").glob("*.glb"))],
        "fox":["fox.mjs","vulpes.py","rig-library.mjs","dun.py",
               *sorted(p.relative_to("tools").as_posix() for p in Path("tools/fox").glob("*.glb"))],
        "equid":["equid.py","equid.mjs","rig-library.mjs","steppe.py","dun.py",
                 *sorted(p.relative_to("tools").as_posix() for p in Path("tools/equid").glob("*.glb"))],
        "permian":["river.py","hide.py","girdle.py","permian.py"],
        "river":["river.py","hide.py","girdle.py"],
        "koi":["koi.py","salmon_skin.py"],
        "percid":["koi.py","salmon_skin.py","percids.py"],
        "school":["koi.py","salmon_skin.py"],
        "aviary":["raptor.py","perch.py","vane.py","flight.mjs","rig-library.mjs","flight.py",
                  *sorted(p.relative_to("tools").as_posix() for p in Path("tools/avian").glob("*.glb"))]
    }
    # Lifetime is one plan, not the whole process: the second plan must
    # detect source changes made while Blender was exporting.
    from functools import lru_cache
    source_digest = lru_cache(maxsize=None)(digest)
    version = subprocess.check_output(["blender","--version"],text=True).splitlines()[0]
    inputs = {}
    names = set()
    for name,key,family,p in entries():
        if not re.fullmatch("[a-z]+(?:-[a-z]+)*",key) or key.endswith(("-far","-mid")) or key in inputs or name in names:
            raise ValueError(f"Duplicate or invalid asset: {name}/{key}")
        names.add(name)
        params = {k:v for k,v in p.items() if k not in {"cost","stride","speed","latin","extinct"}}
        sources = {s:source_digest(Path("tools")/s) for s in [*families[family],"cavity.py"]}
        if family=="river" and p:
            sources["crocodilians.py"]=source_digest(Path("tools/crocodilians.py"))
            params["stride"]=p["stride"]
        if family=="elephant":
            weave="dun.py" if p["wool"] else "wrinkles.py"
            sources[weave]=source_digest(Path("tools")/weave)
            params["stride"]=p["stride"]
        if family in {"primate","sauropod","bear","permian","stegosaur","ankylosaur","hadrosaur"}:params["stride"]=p["stride"]
        if family=="bovid":
            for field,lo,hi in [("horn",.85,1.43),("tail",.43,.79),("bend",.1,1.3),("twist",0,.084),("hoof",.9,1.34),("mane",.11,.43),("cadence",-.04,.04),*((k,.63,1.3) for k in ("rib","neck","cheek","ear"))]:
                if type(p.get(field)) not in (int,float) or not lo<=p[field]<=hi:raise ValueError(f"Invalid {key} {field}")
            if len(p["coat"])!=3 or not all(.01<c<1 for c in p["coat"]):raise ValueError(f"Invalid {key} coat")
        if family=="cervid":
            for field,lo,hi in [("spots",0,8),("tail",.18,.41),("rise",-.26,.22),("cadence",-.04,.04),*((k,.78,1.3) for k in ("rib","neck","cheek","ear"))]:
                if type(p.get(field)) not in (int,float) or not lo<=p[field]<=hi:raise ValueError(f"Invalid {key} {field}")
            if type(p["spots"])!=int or len(p["coat"])!=3 or not all(.01<c<1 for c in p["coat"]):raise ValueError(f"Invalid {key} coat")
            if len(p["crown"])<3 or any(len(branch)<2 or any(not(.04<x<.53 and .4<u<1.68 and 1.8<z<3 and 0<r<=.05) for x,u,z,r in branch) for branch in p["crown"]):
                raise ValueError(f"Invalid {key} antlers")
        if family=="equid" and key!="takhi":
            sources["zebra.py"]=digest("tools/zebra.py")
            for field,lo,hi in [("bands",4,16),("ear",1,1.65),("round",1,1.8),("dewlap",0,.13),("tuck",0,.09),("cadence",-.04,.04),*((k,.78,1.3) for k in ("rib","quarter","neck","cheek","crest","stock"))]:
                if type(p.get(field)) not in (int,float) or not lo<=p[field]<=hi:
                    raise ValueError(f"Invalid {key} {field}")
        if family=="percid":
            for field,lo,hi in [("spines",11,17),("rays",10,23),("bars",4,10),("hump",0,.04),("rear",.04,.09)]:
                value=p["split"].get(field)
                if type(value) not in ((int,) if lo>=1 else (int,float)) or not lo<=value<=hi:
                    raise ValueError(f"Invalid {key} {field}")
        if family=="koi" and key!="koi":
            sources["cyprinids.py"]=source_digest(Path("tools/cyprinids.py"))
        if family in {"school","percid"} or (family=="koi" and key!="koi"):
            face=p.get("cranium")
            limits={"eye":(.26,.30),"height":(.014,.024),"radius":(.009,.016),
                    "gill":(.17,.215),"sweep":(.02,.04),"tilt":(-.015,.015),
                    "gape":(.22,.29),"breadth":(.8,1.18),"brow":(.8,1.15),"rise":(-.005,.005)}
            if (not isinstance(face,dict) or any(
                type(face.get(k)) not in (int,float) or not lo<=face[k]<=hi for k,(lo,hi) in limits.items())
                or not isinstance(face.get("iris"),list) or len(face["iris"])!=3
                or any(type(v) not in (int,float) or not 0<=v<=1 for v in face["iris"])
                or face["gape"]>=face["eye"]):
                raise ValueError(f"Invalid cranium for {key}")
        if family=="school" and "sail" in p:
            sail=p["sail"]
            bounds={"front":(.10,.14),"base":(.20,.25),"sweep":(.05,.09)}
            if not isinstance(sail,dict) or type(sail.get("rays"))!=int or not 16<=sail["rays"]<=23 or any(
                    type(sail.get(k)) not in (float,int) or not lo<=sail[k]<=hi for k,(lo,hi) in bounds.items()):
                raise ValueError(f"Invalid display fin for {key}")
            sources["dorsal.py"]=digest("tools/dorsal.py")
        if family=="aviary":
            for field in ("hook","talon"):
                value=p.get(field,1 if field=="talon" else None)
                if type(value) not in (int,float) or not .7<=value<=1.6:
                    raise ValueError(f"Invalid claw proportions for {key}")
            pigment=p.get("shank")
            if not isinstance(pigment,list) or len(pigment)!=3 or any(
                    type(v) not in (int,float) or not 0<v<=1 for v in pigment):
                raise ValueError(f"Invalid tarsus pigment for {key}")
            # Ten shaft tips in rig coordinates, from the inner hand outward.
            # Declining rearward offset keeps adjacent rays from crossing.
            fan=p.get("primaries")
            if (not isinstance(fan,list) or len(fan)!=10 or
                not all(isinstance(pair,list) and len(pair)==2 and
                        all(type(v) in (int,float) for v in pair) and
                        1.0<pair[0]<2.0 and -.5<pair[1]<.85 for pair in fan) or
                any(a[1]<=b[1] for a,b in zip(fan,fan[1:]))):
                raise ValueError(f"Invalid primary fan for {key}")
            # Stay within the mantle surface and leave the eye sockets clear.
            contour=p.get("contour")
            bounds={"length":(.75,1.20),"lift":(.55,1.35),"shaft":(0,.85)}
            if not isinstance(contour,dict) or any(
                    type(contour.get(k)) not in (float,int) or not lo<=contour[k]<=hi
                    for k,(lo,hi) in bounds.items()):
                raise ValueError(f"Invalid contour feathers for {key}")
            params["stride"]=p["stride"]
            sources["meshoptimizer"]=json.loads(Path("package-lock.json").read_text())["packages"]["node_modules/meshoptimizer"]
        if family in {"equid","fox","felid","cervid","bovid"}:sources["meshoptimizer"]=json.loads(Path("package-lock.json").read_text())["packages"]["node_modules/meshoptimizer"]
        blob = json.dumps([name,version,params,sources],sort_keys=True).encode()
        inputs[key] = hashlib.sha256(blob).hexdigest()
    return inputs

def run(*args,**env):
    clean = dict(os.environ)
    # Blender resolves relative -P scripts from PWD even after chdir.
    clean["PWD"] = str(root)
    for k in ["CHECK","ASSET_OUT","FISH","BIRD","SPECIES","LOD","RIVER_LOD","MODEL_STAGE"]:
        clean.pop(k,None)
    return subprocess.run(args,check=True,env={**clean,**env})

def build():
    parser=argparse.ArgumentParser()
    parser.add_argument("--force",action="store_true")
    parser.add_argument("--resume",action="store_true",
                        help="Reuse unchanged staged exports after failure. All QA still runs.")
    from draft_cache import save, restore
    drafts = root / "generated" / "drafts"
    parser.add_argument("--plan",action="store_true")
    parser.add_argument("--check",action="store_true",help="Rebuild and compare in staging only")
    parser.add_argument("--family",choices=["primate","sauropod","elephant","bear","hadrosaur","ankylosaur","bovid","stegosaur","skate","felid","cetacean","mosasaur","plesiosaur","dromaeosaur","ceratopsian","terrapin","pterosaur","ichthyosaur","cervid","catshark","fox","river","koi","school","aviary","equid","percid","permian"])
    parser.add_argument("--species",action="append",default=[],metavar="NAME",
                        help="Chinese name or asset key. Repeat to select a subset.")
    options=parser.parse_args()
    if (root/".factory-recovery").exists():
        sys.exit("Unfinished or active promotion: inspect .factory-recovery before retrying")
    roster=list(entries())
    subprocess.run(["node","tools/contract.mjs"],check=True,text=True,
        input=json.dumps([[name,key,family] for name,key,family,_ in roster]))
    inputs=plan()
    baseline={path:path.read_bytes() if path.exists() else None
              for path in [cache,Path("docs/assets.json")]}
    last=json.loads(baseline[cache]) if baseline[cache] is not None else {}
    selected=set(options.species)
    known={alias for name,key,family,_ in roster if not options.family or family==options.family
           for alias in (name,key)}
    if selected-known:
        parser.error("Unknown species in selection: "+", ".join(sorted(selected-known)))
    pending=[]
    for name,key,family,p in roster:
        if options.family and family!=options.family:continue
        if selected and not selected.intersection((name,key)):continue
        record=last.get(key,{})
        files=[output(key,lod) for lod in lods]
        valid=record.get("source")==inputs[key] and all(
            (Path("public")/f).is_file() and digest(Path("public")/f)==record["outputs"].get(f) for f in files)
        if not valid or options.force:
            pending.append((name,key,family))
    print("Rebuild:",[key for _,key,_ in pending],"of",len(inputs),flush=True)
    if options.plan or (selected and not pending and not options.check):return
    families={f for _,_,f in pending}
    if families & {"river","permian"}:run(sys.executable,"tools/hide.py")
    if families & {"school","koi","percid"}:run(sys.executable,"tools/salmon_skin.py",*[k for _,k,f in pending if f in {"school","koi","percid"}])
    if "dromaeosaur" in families:run(sys.executable,"tools/pennon.py",*[k for _,k,f in pending if f=="dromaeosaur"])
    if "hadrosaur" in families:run(sys.executable,"tools/hadrosaurs.py",*[k for _,k,f in pending if f=="hadrosaur"])
    if "ankylosaur" in families:run(sys.executable,"tools/ankylosaurs.py",*[k for _,k,f in pending if f=="ankylosaur"])
    if "stegosaur" in families:run(sys.executable,"tools/stegosaurs.py",*[k for _,k,f in pending if f=="stegosaur"])
    if "ceratopsian" in families:run(sys.executable,"tools/pebble.py",*[k for _,k,f in pending if f=="ceratopsian"])
    if "terrapin" in families:run(sys.executable,"tools/scute.py",*[k for _,k,f in pending if f=="terrapin"])
    if "pterosaur" in families:run(sys.executable,"tools/patagium.py",*[k for _,k,f in pending if f=="pterosaur"])
    if "cetacean" in families:run(sys.executable,"tools/cetaceans.py",*[k for _,k,f in pending if f=="cetacean"])
    if "mosasaur" in families:run(sys.executable,"tools/mosasaurs.py",*[k for _,k,f in pending if f=="mosasaur"])
    if "plesiosaur" in families:run(sys.executable,"tools/plesiosaurs.py",*[k for _,k,f in pending if f=="plesiosaur"])
    if "ichthyosaur" in families:run(sys.executable,"tools/pelagic.py",*[k for _,k,f in pending if f=="ichthyosaur"])
    if "skate" in families:run(sys.executable,"tools/skates.py",*[k for _,k,f in pending if f=="skate"])
    if "catshark" in families:run(sys.executable,"tools/denticle.py",*[k for _,k,f in pending if f=="catshark"])
    if "sauropod" in families:run(sys.executable,"tools/sauropods.py",*[k for _,k,f in pending if f=="sauropod"])
    if "elephant" in families:
        pelts=json.loads(Path("tools/elephants.json").read_text())
        for weave in sorted({"dun" if pelts[k]["wool"] else "wrinkles" for _,k,f in pending if f=="elephant"}):
            run(sys.executable,"tools/"+weave+".py")
    if families & {"bear","primate"} and not families & {"fox","felid"}:run(sys.executable,"tools/dun.py")
    if families & {"fox","felid"}:
        run("node","tools/fox.mjs")
        run(sys.executable,"tools/dun.py")
    if families & {"equid","cervid","bovid"}:
        run("node","tools/equid.mjs")
        run(*blender,"tools/equid.py")
        run(sys.executable,"tools/dun.py")
        if "cervid" in families:run(sys.executable,"tools/deercoat.py",*[k for _,k,f in pending if f=="cervid"])
        if "equid" in families:run(sys.executable,"tools/zebra.py",*[k for _,k,f in pending if f=="equid" and k!="takhi"])
    if "aviary" in families:
        run("node","tools/flight.mjs")
        run(*blender,"tools/flight.py")
        run(sys.executable,"tools/vane.py")
    with tempfile.TemporaryDirectory(dir=root) as folder:
        stage=Path(folder)
        failed=[]
        changed=[]
        fresh=[]
        for name,key,family in pending:
            script={"primate":"primate","sauropod":"sauropod","elephant":"elephant","bear":"bear","hadrosaur":"hadrosaur","ankylosaur":"ankylosaur","bovid":"bovid","stegosaur":"stegosaur","skate":"skate","felid":"felid","cetacean":"cetacean","mosasaur":"mosasaur","plesiosaur":"plesiosaur","dromaeosaur":"dromaeosaur","ceratopsian":"ceratopsian","terrapin":"terrapin","pterosaur":"pterosaur","ichthyosaur":"ichthyosaur","cervid":"cervid","catshark":"catshark","fox":"vulpes","permian":"river","equid":"steppe","river":"river","koi":"koi","school":"koi","percid":"koi","aviary":"raptor"}[family]
            for lod in lods:
                f=output(key,lod)
                if (options.resume and not options.force and not options.check
                        and restore(drafts,stage/f,inputs[key])):
                    print("Resumed draft:",f,flush=True)
                    continue
                try:
                    run(*blender,"tools/"+script+".py",ASSET_OUT=folder,LOD=lod,RIVER_LOD=lod,SPECIES=key,FISH=name,BIRD=name)
                    if not (stage/f).is_file():failed.append(f)
                    else:fresh.append((key,stage/f))
                except subprocess.CalledProcessError:failed.append(f)
        if options.resume and fresh:
            if inputs!=plan():sys.exit("Source changed during export, discarding drafts")
            for key,model in fresh:save(drafts,model,inputs[key])
        if failed:sys.exit("Failed builds: "+str(failed))
        for key in inputs:
            for lod in lods:
                f=output(key,lod)
                old=Path("public")/f
                if not (stage/f).is_file():os.link(old,stage/f)
                elif not old.is_file() or digest(stage/f)!=digest(old):changed.append(f)
        report=subprocess.check_output(["node","tools/lint.mjs"],env=dict(os.environ,MODEL_STAGE=folder))
        fish=[key for _,key,family in pending if family in {"koi","school","percid"}]
        if fish:run(*blender,"test/dorsal.py",MODEL_STAGE=folder,BATCH_FISH=json.dumps(fish))
        quads=[key for _,key,family in pending if family in {"river","permian"}]
        if quads:run(*blender,"test/tetrapod.py",MODEL_STAGE=folder,BATCH_QUADS=json.dumps(quads))
        primates=[key for _,key,family in pending if family=="primate"]
        if primates:run(*blender,"test/primate.py",MODEL_STAGE=folder,BATCH_PRIMATES=json.dumps(primates))
        longnecks=[key for _,key,family in pending if family=="sauropod"]
        if longnecks:run(*blender,"test/sauropod.py",MODEL_STAGE=folder,BATCH_SAUROPODS=json.dumps(longnecks))
        elephants=[key for _,key,family in pending if family=="elephant"]
        if elephants:run(*blender,"test/elephant.py",MODEL_STAGE=folder,BATCH_ELEPHANTS=json.dumps(elephants))
        bears=[key for _,key,family in pending if family=="bear"]
        if bears:run(*blender,"test/bear.py",MODEL_STAGE=folder,BATCH_BEARS=json.dumps(bears))
        cats=[key for _,key,family in pending if family=="felid"]
        if cats:run(*blender,"test/felid.py",MODEL_STAGE=folder,BATCH_FELIDS=json.dumps(cats))
        foxes=[key for _,key,family in pending if family=="fox"]
        if foxes:run(*blender,"test/vulpes.py",MODEL_STAGE=folder,BATCH_FOXES=json.dumps(foxes))
        birds=[key for _,key,family in pending if family=="aviary"]
        if birds:run(*blender,"test/mantle.py",MODEL_STAGE=folder,BATCH_BIRDS=json.dumps(birds))
        skates=[key for _,key,family in pending if family=="skate"]
        if skates:run(*blender,"test/skate.py",MODEL_STAGE=folder,BATCH_SKATES=json.dumps(skates))
        sharks=[key for _,key,family in pending if family=="catshark"]
        if sharks:run(*blender,"test/catshark.py",MODEL_STAGE=folder,BATCH_SHARKS=json.dumps(sharks))
        oxen=[key for _,key,family in pending if family=="bovid"]
        if oxen:run(*blender,"test/bovid.py",MODEL_STAGE=folder,BATCH_BOVID=json.dumps(oxen))
        deer=[key for _,key,family in pending if family=="cervid"]
        if deer:run(*blender,"test/cervid.py",MODEL_STAGE=folder,BATCH_DEER=json.dumps(deer))
        pods=[k for _,k,f in pending if f=="cetacean"]
        if pods:run(*blender,"test/cetacean.py",MODEL_STAGE=folder,BATCH_PODS=json.dumps(pods))
        scullers=[k for _,k,f in pending if f=="mosasaur"]
        if scullers:run(*blender,"test/mosasaur.py",MODEL_STAGE=folder,BATCH_SCULLERS=json.dumps(scullers))
        paddles=[k for _,k,f in pending if f=="plesiosaur"]
        if paddles:run(*blender,"test/plesiosaur.py",MODEL_STAGE=folder,BATCH_PADDLES=json.dumps(paddles))
        marine=[k for _,k,f in pending if f=="ichthyosaur"]
        if marine:run(*blender,"test/ichthyosaur.py",MODEL_STAGE=folder,BATCH_MARINE=json.dumps(marine))
        runners=[k for _,k,f in pending if f=="dromaeosaur"]
        if runners:run(*blender,"test/dromaeosaur.py",MODEL_STAGE=folder,BATCH_TALON=json.dumps(runners))
        bills=[k for _,k,f in pending if f=="hadrosaur"]
        if bills:run(*blender,"test/hadrosaur.py",MODEL_STAGE=folder,BATCH_BILL=json.dumps(bills))
        clubs=[k for _,k,f in pending if f=="ankylosaur"]
        if clubs:run(*blender,"test/ankylosaur.py",MODEL_STAGE=folder,BATCH_CLUB=json.dumps(clubs))
        plates=[k for _,k,f in pending if f=="stegosaur"]
        if plates:run(*blender,"test/stegosaur.py",MODEL_STAGE=folder,BATCH_ARMOR=json.dumps(plates))
        crowns=[k for _,k,f in pending if f=="ceratopsian"]
        if crowns:run(*blender,"test/ceratopsian.py",MODEL_STAGE=folder,BATCH_FRILL=json.dumps(crowns))
        shells=[k for _,k,f in pending if f=="terrapin"]
        if shells:run(*blender,"test/terrapin.py",MODEL_STAGE=folder,BATCH_SHELL=json.dumps(shells))
        pteros=[k for _,k,f in pending if f=="pterosaur"]
        if pteros:run(*blender,"test/pterosaur.py",MODEL_STAGE=folder,BATCH_PTERO=json.dumps(pteros))
        if inputs!=plan():sys.exit("Source changed during batch, discarding")
        print("Different outputs:",changed)
        if options.check:return
        for _,key,_ in pending:
            last[key]={"source":inputs[key],"outputs":{output(key,lod):digest(stage/output(key,lod)) for lod in lods}}
        from promotion import promote
        promote(root,stage,changed,report,last,baseline)

if __name__=="__main__":build()
