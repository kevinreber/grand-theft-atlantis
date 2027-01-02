"""Render both detail levels and check that each reef swimmer moves.
Run with python tests/reef.py against the local server used by tests/story.py.
"""
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text)
            if message.type == 'error' else None)
    scripts = ['lib/three.min', 'js/core', 'lib/merfolk', 'js/creatures']
    page.route('**/reef-test.html', lambda route: route.fulfill(
        content_type='text/html',
        body=''.join(f'<script src="{s}.js"></script>' for s in scripts)))
    url = argv[1] if len(argv) > 1 else 'http://localhost:8000/'
    page.goto(url.rstrip('/') + '/reef-test.html')
    results = page.evaluate("""()=>{
      const renderer = new THREE.WebGLRenderer(), scene = new THREE.Scene();
      renderer.setSize(360, 240);
      scene.add(new THREE.HemisphereLight(0xffffff,0x99bbcc,2));
      const camera = new THREE.PerspectiveCamera(36,1.5,.1,100);
      camera.position.set(7.3,2.6,3.7);
      camera.lookAt(0,.32,-1.05);
      const results = {};
      // Reef species are defined separately from the active civilian roster.
      for (const c of REEF_FOLK) {
        const geo=merGeo({id:c.id, species:c}), mat=bodyMat(1,{mer:true,swim:c.swim});
        geo.computeBoundingBox();
        results[c.name]={span:geo.boundingBox.getSize(V()).x, tail:-geo.boundingBox.min.z};
        for (const g of [geo,distantSwimmer(geo)]) {
          for (const a of Object.values(g.attributes)) {
            if (!a.array.every(Number.isFinite)) throw Error(c.name+' invalid vertices');
          }
          if (!g.index.array.every(i=>i<g.attributes.position.count)) throw Error(c.name+' index');
          const weights=g.attributes.armWeights;
          if(!weights.normalized || !weights.array.some(w=>w>0)) throw Error(c.name+' missing rig');
          for(let i=0;i<weights.count;i++){
            if(weights.getY(i)>weights.getX(i)) throw Error(c.name+' elbow exceeds shoulder');
          }
          const mesh=new THREE.Mesh(g,mat);
          scene.add(mesh);
          const frame=t=>{
            mat.uB.value.x=t;
            renderer.render(scene,camera);
            return renderer.domElement.toDataURL();
          };
          if (frame(0)===frame(2)) throw Error(c.name+' motion');
          scene.remove(mesh);
        }
      }
      // Hold time and pose fixed to isolate the crowd reaction. At the
      // same stage of the stroke, moving slots must preserve the expression.
      const citizen=CITIZENS[0], g=citizen.make(), mat=bodyMat(1,{mer:true});
      const mood=new THREE.InstancedBufferAttribute(new Float32Array(6),3);
      g.setAttribute('mood',mood);
      const swimmer=new THREE.InstancedMesh(g,mat,2);
      scene.add(swimmer);
      camera.position.set(.6,1.27,2.53);
      camera.lookAt(0,1.18,1.58);
      const pose=(slot,alarm,drift=0)=>{
        for(let i=0;i<2;i++){
          swimmer.setMatrixAt(i,new THREE.Matrix4().makeTranslation(i===slot?0:100,0,0));
          mood.setXYZ(i,1.2,alarm,drift);
        }
        mood.needsUpdate=swimmer.instanceMatrix.needsUpdate=true;
        renderer.render(scene,camera);
        return renderer.domElement.toDataURL();
      };
      const calm=pose(0,0);
      if(calm!==pose(1,0)) throw Error('crowd slot changed pose');
      if(calm===pose(1,1)) throw Error('no visible reaction');
      mat.focus.value.set(2,1.3,5);
      if(calm===pose(0,0)) throw Error('no gaze shift');
      // Hold stroke phase constant while checking the blink.
      OC.oT.value.x=1.1;
      mat.uB.value.x=-9.9;
      const closed=pose(0,0);
      mat.uB.value.x=0;
      OC.oT.value.x=0;
      if(closed===pose(0,0)) throw Error('no blink');
      camera.position.set(2,1.9,-1); camera.lookAt(0,.98,.9);
      if(pose(0,0,-1)===pose(0,0,1)) throw Error("hair ignores turns");
      return results;
    }""")
    assert not errors, errors
    assert results['Moonveil']["tail"] > results['Sunfin']["tail"] + .6, results
    assert results['Lionfish']["span"] > results['Sunfin']["span"] + .4, results
    print(results)
    browser.close()
