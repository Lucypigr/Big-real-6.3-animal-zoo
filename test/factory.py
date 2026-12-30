"""Exercise source and output invalidation without modifying the working tree."""
from pathlib import Path
import tempfile
import json
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as folder:
    project = Path(folder)
    for name in ['src', 'docs','public']:
        (project/name).mkdir()
    shutil.copytree(root/'tools',project/'tools')
    # Keep the runtime imports of the factory contract, including tray recipes.
    shutil.copytree(root/"src",project/"src",dirs_exist_ok=True)
    for file in ["docs/build-inputs.json","package-lock.json"]:
        shutil.copyfile(root/file,project/file)
    for path in (root/'public').glob('*.glb'):
        (project/'public'/path.name).symlink_to(path)
    total=len(json.loads((project/"docs/build-inputs.json").read_text()))
    def check(names):
        result=subprocess.check_output([sys.executable,'tools/factory.py','--plan'],cwd=project,text=True)
        assert f'Rebuild: {names} of {total}' in result,result
        print(result.strip())
    check([])
    shape=project/"tools/cyprinids.json"
    fish=json.loads(shape.read_text())
    fish["grasscarp"]["carp"]["rays"]+=1
    shape.write_text(json.dumps(fish))
    check(["grasscarp"])
    shutil.copyfile(root/"tools/cyprinids.json",shape)
    shape=project/"tools/primates.json"
    monkeys=json.loads(shape.read_text())
    monkeys["japanese-macaque"]["tail"]+=.031
    shape.write_text(json.dumps(monkeys))
    check(["japanese-macaque"])
    shutil.copyfile(root/"tools/primates.json",shape)
    shape=project/"tools/sauropods.json"
    necks=json.loads(shape.read_text())
    necks["magyarosaurus"]["tail"]+=.031
    shape.write_text(json.dumps(necks))
    check(["magyarosaurus"])
    shutil.copyfile(root/"tools/sauropods.json",shape)
    shape=project/"tools/elephants.json"
    elephants=json.loads(shape.read_text())
    elephants["asian-elephant"]["rake"]+=.021
    shape.write_text(json.dumps(elephants))
    check(["asian-elephant"])
    shutil.copyfile(root/"tools/elephants.json",shape)
    with open(project/'tools/wrinkles.py','a') as f:f.write('\n# modified\n')
    check(["savanna-elephant","asian-elephant"])
    shutil.copyfile(root/'tools/wrinkles.py',project/'tools/wrinkles.py')
    shape=project/"tools/bears.json"
    bears=json.loads(shape.read_text())
    bears["moon-bear"]["ear"]-=.031
    shape.write_text(json.dumps(bears))
    check(["moon-bear"])
    shutil.copyfile(root/"tools/bears.json",shape)
    motion=project/"src/felids.json"
    record=json.loads(motion.read_text())
    record["species"]["獵豹"]["gallop"]-=.08
    motion.write_text(json.dumps(record))
    check(["cheetah"])
    shutil.copyfile(root/"src/felids.json",motion)
    shape=project/"tools/felids.json"
    cats=json.loads(shape.read_text())
    cats["leopard"]["curl"]-=.015
    shape.write_text(json.dumps(cats))
    check(["leopard"])
    shutil.copyfile(root/"tools/felids.json",shape)
    cats=json.loads(shape.read_text())
    cats["snow-leopard"]["brush"]-=.09
    shape.write_text(json.dumps(cats))
    check(["snow-leopard"])
    shutil.copyfile(root/"tools/felids.json",shape)
    with open(project/'tools/felid.py','a') as f:f.write('\n# modified\n')
    check(list(cats))
    shutil.copyfile(root/'tools/felid.py',project/'tools/felid.py')
    shape=project/"tools/cetaceans.json"
    whales=json.loads(shape.read_text())
    whales["hector"]["round"]+=.015
    shape.write_text(json.dumps(whales))
    check(["hector"])
    shutil.copyfile(root/"tools/cetaceans.json",shape)
    shape=project/"tools/mosasaurs.json"
    lobes=json.loads(shape.read_text())
    lobes["carinodens"]["tip"]+=.005
    shape.write_text(json.dumps(lobes))
    check(["carinodens"])
    shutil.copyfile(root/"tools/mosasaurs.json",shape)
    shape=project/"tools/plesiosaurs.json"
    flippers=json.loads(shape.read_text())
    flippers["seeleyosaurus"]["sweep"]+=.002
    shape.write_text(json.dumps(flippers))
    check(["seeleyosaurus"])
    shutil.copyfile(root/"tools/plesiosaurs.json",shape)
    shape=project/"tools/dromaeosaurs.json"
    runners=json.loads(shape.read_text())
    runners["velociraptor"]["fan"]+=.002
    shape.write_text(json.dumps(runners))
    check(["velociraptor"])
    shutil.copyfile(root/"tools/dromaeosaurs.json",shape)
    shape=project/"tools/hadrosaurs.json"
    bills=json.loads(shape.read_text())
    bills["parasaurolophus"]["crest"]-=.003
    shape.write_text(json.dumps(bills))
    check(["parasaurolophus"])
    shutil.copyfile(root/"tools/hadrosaurs.json",shape)
    shape=project/"tools/ankylosaurs.json"
    clubs=json.loads(shape.read_text())
    clubs["zuul"]["fin"]-=.003
    shape.write_text(json.dumps(clubs))
    check(["zuul"])
    shutil.copyfile(root/"tools/ankylosaurs.json",shape)
    shape=project/"tools/stegosaurs.json"
    plates=json.loads(shape.read_text())
    plates["huayangosaurus"]["plate"]+=.004
    shape.write_text(json.dumps(plates))
    check(["huayangosaurus"])
    for key,field in [("gigantspinosaurus","scapularReach"),("bashanosaurus","keel")]:
        variant=json.loads((root/"tools/stegosaurs.json").read_text())
        variant[key][field]-=.001
        shape.write_text(json.dumps(variant))
        check([key])
    shutil.copyfile(root/"tools/stegosaurs.json",shape)
    shape=project/"tools/ceratopsians.json"
    crowns=json.loads(shape.read_text())
    crowns["zuniceratops"]["frill"]+=.003
    shape.write_text(json.dumps(crowns))
    check(["zuniceratops"])
    shutil.copyfile(root/"tools/ceratopsians.json",shape)
    shape=project/"tools/terrapins.json"
    shells=json.loads(shape.read_text())
    shells["slider"]["width"]+=.003
    shape.write_text(json.dumps(shells))
    check(["slider"])
    shutil.copyfile(root/"tools/terrapins.json",shape)
    shape=project/"tools/pterosaurs.json"
    wings=json.loads(shape.read_text())
    wings["dorygnathus"]["chord"]+=.01
    shape.write_text(json.dumps(wings))
    check(["dorygnathus"])
    shutil.copyfile(root/"tools/pterosaurs.json",shape)
    shape=project/"tools/ichthyosaurs.json"
    marine=json.loads(shape.read_text())
    marine["mixosaurus"]["down"]+=.01
    shape.write_text(json.dumps(marine))
    check(["mixosaurus"])
    shutil.copyfile(root/"tools/ichthyosaurs.json",shape)
    shape=project/"tools/skates.json"
    rays=json.loads(shape.read_text())
    rays["undulata"]["apex"]-=.005
    shape.write_text(json.dumps(rays))
    check(["undulata"])
    shutil.copyfile(root/"tools/skates.json",shape)
    shape=project/"tools/catsharks.json"
    sharks=json.loads(shape.read_text())
    sharks["smallspotted"]["girth"]+=.01
    shape.write_text(json.dumps(sharks))
    check(["smallspotted"])
    sharks["smallspotted"]["girth"]=0
    shape.write_text(json.dumps(sharks))
    bad=subprocess.run([sys.executable,"tools/factory.py","--plan"],cwd=project,text=True,capture_output=True)
    assert bad.returncode and "Invalid smallspotted girth" in bad.stderr
    shutil.copyfile(root/"tools/catsharks.json",shape)
    foxes=["red-fox","arctic-fox"]
    profile=project/'tools/fox/profiles.json'
    brushes=json.loads(profile.read_text())
    brushes['arctic-fox']['ear']+=.02
    profile.write_text(json.dumps(brushes))
    check(["arctic-fox"])
    shutil.copyfile(root/'tools/fox/profiles.json',profile)
    synapsids=["sphenacodon","secodontosaurus","ctenospondylus","edaphosaurus","lupeosaurus"]
    spec=project/"tools/permian.json"
    fossils=json.loads(spec.read_text())
    fossils["lupeosaurus"]["lean"]+=.02
    spec.write_text(json.dumps(fossils))
    check(["lupeosaurus"])
    fossils=json.loads((root/"tools/permian.json").read_text())
    fossils["edaphosaurus"]["ribs"]=16
    spec.write_text(json.dumps(fossils))
    check(["edaphosaurus"])
    shutil.copyfile(root/"tools/permian.json",spec)
    herd=['takhi','plains','grevy','mountain']
    shape=project/"tools/bovids.json"
    spec=json.loads(shape.read_text())
    oxen=list(spec)
    spec["addax"]["twist"]-=.004
    shape.write_text(json.dumps(spec))
    check(["addax"])
    shutil.copyfile(root/"tools/bovids.json",shape)
    shape=project/"tools/cervids.json"
    profiles_deer=json.loads(shape.read_text())
    deer=list(profiles_deer)
    profiles_deer["sika"]["neck"]+=.01
    shape.write_text(json.dumps(profiles_deer))
    check(["sika"])
    shutil.copyfile(root/"tools/cervids.json",shape)
    with open(project/'tools/dun.py','a') as f:f.write('\n# modified\n')
    check(foxes+list(cats)+list(bears)+list(monkeys)+["woolly-mammoth"]+herd+oxen+deer)
    shutil.copyfile(root/'tools/dun.py',project/'tools/dun.py')
    profile=project/'tools/equid/zebras.json'
    zebras=json.loads(profile.read_text())
    zebras["grevy"]["ear"]=1.55
    profile.write_text(json.dumps(zebras))
    check(["grevy"])
    zebras["grevy"]["ear"]=-1
    profile.write_text(json.dumps(zebras))
    bad=subprocess.run([sys.executable,'tools/factory.py','--plan'],cwd=project,text=True,capture_output=True)
    assert bad.returncode and "Invalid grevy ear" in bad.stderr
    shutil.copyfile(root/'tools/equid/zebras.json',profile)
    shapes=project/"tools/percids.json"
    perches=json.loads(shapes.read_text())
    perches["perch"]["split"]["spines"]=14
    shapes.write_text(json.dumps(perches))
    check(["perch"])
    perches["perch"]["split"]["spines"]=0
    shapes.write_text(json.dumps(perches))
    bad=subprocess.run([sys.executable,"tools/factory.py","--plan"],cwd=project,text=True,capture_output=True)
    assert bad.returncode and "Invalid perch spines" in bad.stderr
    shutil.copyfile(root/"tools/percids.json",shapes)
    school=project/'src/salmonids.json'
    fish=json.loads(school.read_text())
    face=fish["北極紅點鮭"]["cranium"]
    original=face.copy()
    face["brow"]+=.02
    school.write_text(json.dumps(fish))
    check(["char"])
    for key,value in [("radius",0),("gape",.29),("iris",[1,2,3]),("tilt",False)]:
        fish["北極紅點鮭"]["cranium"]={**original,key:value}
        school.write_text(json.dumps(fish))
        bad=subprocess.run([sys.executable,'tools/factory.py','--plan'],cwd=project,text=True,capture_output=True)
        assert bad.returncode and "Invalid cranium for char" in bad.stderr
    fish["北極紅點鮭"]["cranium"]=original
    fish['北極茴魚']['sail']['rays']=18
    school.write_text(json.dumps(fish))
    check(['grayling'])
    fish['北極茴魚']['sail']['rays']=0
    school.write_text(json.dumps(fish))
    result=subprocess.run([sys.executable,'tools/factory.py','--plan'],cwd=project,text=True,capture_output=True)
    assert result.returncode and "Invalid display fin for grayling" in result.stderr
    shutil.copyfile(root/'src/salmonids.json',school)
    for source, expected in [("dorsal.py", ["grayling"]), ("koi.py", ["koi","crucian","grasscarp","perch","yellowperch","walleye","rainbow","char","grayling"])]:
        with open(project/'tools'/source,'a') as f:f.write('\n# modified\n')
        check(expected)
        shutil.copyfile(root/'tools'/source,project/'tools'/source)
    bird=project/'src/raptors.json'
    profiles=json.loads(bird.read_text())
    original=profiles["哈斯特鷹"].copy()
    for key,value,reason in [("shank",[.3,1.2,0],"tarsus pigment"),
                             ("talon",2,"claw proportions"),("hook",False,"claw proportions")]:
        profiles["哈斯特鷹"]={**original,key:value}
        bird.write_text(json.dumps(profiles))
        result=subprocess.run([sys.executable,"tools/factory.py","--plan"],cwd=project,text=True,capture_output=True)
        assert result.returncode and f"Invalid {reason} for haast" in result.stderr
    profiles["哈斯特鷹"]=dict(original,hook=1.31)
    bird.write_text(json.dumps(profiles))
    check(["haast"])
    profiles["哈斯特鷹"]=original
    contour=profiles['黑鳶']['contour']
    for bad in (None,{},dict(contour,length=0),dict(contour,lift=2),dict(contour,shaft=True)):
        profiles['黑鳶']['contour']=bad
        bird.write_text(json.dumps(profiles))
        result=subprocess.run([sys.executable,'tools/factory.py','--plan'],cwd=project,text=True,capture_output=True)
        assert result.returncode and "Invalid contour feathers for kite" in result.stderr
    profiles['黑鳶']['contour']=dict(contour,length=1.01)
    bird.write_text(json.dumps(profiles))
    check(["kite"])
    profiles['黑鳶']['contour']=contour
    fan=profiles['白腹海鵰']['primaries']
    for bad in (fan[:9],fan[::-1],fan[:9]+[[1.7]]):
        profiles['白腹海鵰']['primaries']=bad
        bird.write_text(json.dumps(profiles))
        result=subprocess.run([sys.executable,'tools/factory.py','--plan'],cwd=project,text=True,capture_output=True)
        assert result.returncode and "Invalid primary fan for sea-eagle" in result.stderr
    profiles['白腹海鵰']['primaries']=fan
    profiles['白腹海鵰']['primaries'][4][0]+=.01
    bird.write_text(json.dumps(profiles))
    check(['sea-eagle'])
    profiles=json.loads((root/'src/raptors.json').read_text())
    profiles['白腹海鵰']['fingers']+=.01
    bird.write_text(json.dumps(profiles))
    check(['sea-eagle'])
    profiles=json.loads((root/'src/raptors.json').read_text())
    profiles['黑鳶']['cost']+=10
    bird.write_text(json.dumps(profiles))
    check([])
    profiles["黑鳶"]["stride"]+=.02
    bird.write_text(json.dumps(profiles))
    check(["kite"])
    profiles["黑鳶"]["stride"]=json.loads((root/"src/raptors.json").read_text())["黑鳶"]["stride"]
    profiles['黑鳶']['bill']+=.12
    bird.write_text(json.dumps(profiles))
    check(['kite'])
    shutil.copyfile(root/'src/raptors.json',bird)
    with open(project/'tools/vane.py','a') as f:f.write('\n# modified\n')
    check([p['asset'] for p in profiles.values()])
    shutil.copyfile(root/'tools/vane.py',project/'tools/vane.py')
    (project/'public/char-mid.glb').unlink()
    check(['char'])
    (project/'public/char-mid.glb').symlink_to(root/'public/char-mid.glb')
    with open(project/'tools/salmon_skin.py','a') as f:f.write('\n# modified\n')
    check(['koi','crucian','grasscarp','perch','yellowperch','walleye','rainbow','char','grayling'])
    shutil.copyfile(root/'tools/salmon_skin.py',project/'tools/salmon_skin.py')
    with open(project/'tools/hide.py','a') as f:f.write('\n# modified\n')
    check(['river','sail','alligator','freshie','cuban','tomistoma']+synapsids)
    shutil.copyfile(root/'tools/hide.py',project/'tools/hide.py')
    with open(project/'tools/girdle.py','a') as f:f.write('\n# modified\n')
    check(['river','sail','alligator','freshie','cuban','tomistoma']+synapsids)
    shutil.copyfile(root/'tools/girdle.py',project/'tools/girdle.py')
    crocs=project/'tools/crocodilians.json'
    for asset in ["freshie","cuban","tomistoma"]:
        shapes=json.loads((root/"tools/crocodilians.json").read_text())
        shapes[asset]["keel"]+=.01
        crocs.write_text(json.dumps(shapes))
        check([asset])
    shutil.copyfile(root/'tools/crocodilians.json',crocs)
    lock = project/'package-lock.json'
    spec = json.loads(lock.read_text())
    spec["version"]="1.7.0"
    lock.write_text(json.dumps(spec))
    check([])
    spec["packages"]["node_modules/meshoptimizer"]["version"]="1.7.0"
    lock.write_text(json.dumps(spec))
    check(foxes+list(cats)+herd+[p['asset'] for p in profiles.values()]+oxen+deer)
    shutil.copyfile(root/'package-lock.json',lock)
    with open(project/'tools/cavity.py','a') as f:f.write('\n# modified\n')
    check(['river','sail','koi','alligator','freshie','cuban','tomistoma','crucian','grasscarp']+foxes+list(cats)+list(bears)+list(monkeys)+list(necks)+list(elephants)+synapsids+herd+['perch','yellowperch','walleye','rainbow','char','grayling','kite','sea-eagle','haast']+list(rays)+list(sharks)+oxen+deer+list(whales)+list(lobes)+list(flippers)+list(marine)+list(wings)+list(shells)+list(bills)+list(clubs)+list(plates)+list(crowns)+list(runners))
    shutil.copyfile(root/'tools/cavity.py',project/'tools/cavity.py')
    with open(project/'tools/pebble.py','a') as f:f.write('\n# modified\n')
    check(list(necks)+list(bills)+list(clubs)+list(plates)+list(crowns))
    shutil.copyfile(root/'tools/pebble.py',project/'tools/pebble.py')
    runtime=project/'src/stegosaurs.json'
    step=json.loads(runtime.read_text())
    step["species"]["重慶龍"]["stride"]+=.008
    runtime.write_text(json.dumps(step))
    check(["chungkingosaurus"])
    shutil.copyfile(root/"src/stegosaurs.json",runtime)
    runtime=project/'src/ankylosaurs.json'
    step=json.loads(runtime.read_text())
    step["species"]["包頭龍"]["stride"]+=.008
    runtime.write_text(json.dumps(step))
    check(["euoplocephalus"])
    shutil.copyfile(root/"src/ankylosaurs.json",runtime)
    runtime=project/'src/hadrosaurs.json'
    step=json.loads(runtime.read_text())
    step["species"]["埃德蒙頓龍"]["stride"]+=.008
    runtime.write_text(json.dumps(step))
    check(["edmontosaurus"])
