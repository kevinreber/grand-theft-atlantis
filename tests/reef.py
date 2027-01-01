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
      for (const c of CITIZENS.filter(c=>c.swim)) {
        const geo=c.make(), mat=bodyMat(c.mode,{mer:true,swim:c.swim});
        geo.computeBoundingBox();
        results[c.say]={span:geo.boundingBox.getSize(V()).x, tail:-geo.boundingBox.min.z};
        for (const g of [geo,distantSwimmer(geo)]) {
          for (const a of Object.values(g.attributes)) {
            if (!a.array.every(Number.isFinite)) throw Error(c.say+' invalid vertices');
          }
          if (!g.index.array.every(i=>i<g.attributes.position.count)) throw Error(c.say+' index');
          const mesh=new THREE.Mesh(g,mat);
          scene.add(mesh);
          const frame=t=>{
            mat.uB.value.x=t;
            renderer.render(scene,camera);
            return renderer.domElement.toDataURL();
          };
          if (frame(0)===frame(2)) throw Error(c.say+' motion');
          scene.remove(mesh);
        }
      }
      return results;
    }""")
    assert not errors, errors
    assert results['Moonveil']["tail"] > results['Sunfin']["tail"] + .6, results
    assert results['Lionfish']["span"] > results['Sunfin']["span"] + .4, results
    print(results)
    browser.close()
