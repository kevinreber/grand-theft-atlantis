"""Bake clothed swimmers for the standalone game. Requires NumPy and SciPy.
Pass a directory containing base.obj, default.mhskel, default_weights.mhw and
the five adult shape targets listed below. See docs/merfolk/SOURCES.md.
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

src = Path(sys.argv[1])
rig = json.loads((src / 'default.mhskel').read_text())
weights = json.loads((src / 'default_weights.mhw').read_text())['weights']
vertices, faces = [], []
for line in (src / 'base.obj').read_text().splitlines():
    if line.startswith('v '):
        vertices.append([float(n) for n in line.split()[1:]])
    if line.startswith('g '):
        group = line.split()[1]
    if line.startswith('f ') and group == 'body':
        faces.append([int(n.split('/')[0])-1 for n in line.split()[1:]])
base = np.array(vertices)
faces = np.array(faces)


def joint(v, name):
    return v[rig['joints'][rig['bones'][name]['head']]].mean(0)


def shape(name):
    v = base.copy()
    target = np.loadtxt(src / (name + '-young.target'))
    v[target[:, 0].astype(int)] += target[:, 1:]
    return v


def unit(v):
    return v / np.linalg.norm(v)


def rotate(v, direction, new_direction):
    axis = np.cross(unit(direction), unit(new_direction))
    angle = np.arctan2(np.linalg.norm(axis), unit(direction) @ unit(new_direction))
    return Rotation.from_rotvec(unit(axis)*angle).apply(v)


def smooth(x):
    x = np.clip(x, 0, 1)
    return x*x*(3-2*x)


def rgb(hexcode):
    return np.array(list(bytes.fromhex(hexcode)), dtype=float)


def mix(a, b, q):
    return a + (b-a)*np.asarray(q)[..., None]


def bake(v, skin, fabric, beard, officer=False, stroke=None):
    # Fit the torso to the tail. Blend from the ribcage to a level eye line.
    shoulder = joint(v, 'upperarm01.L')
    eye = joint(v, 'eye.L')
    waist = joint(v, 'spine03')[1]
    t = (v[:,1]-waist)/(shoulder[1]-waist)
    x, y, z = v.T
    dz = z - (.57 - .32*t)
    body = np.column_stack([x*.184, .055 + .51*t - .157*dz, .132 + .826*t + .105*dz])
    face = (v - [0, eye[1], eye[2]-.67])*.194 + [0,.947,1.25]
    neck = smooth((y-shoulder[1]-.19)/(eye[1]-shoulder[1]-1.00)) * smooth((1.13-abs(x))/.32)
    posed = mix(body, face, neck)
    hand = np.zeros(len(v))
    swing = np.zeros(len(v))
    for sign, side in [(1,'.L'),(-1,'.R')]:
        arm, forearm = np.zeros((2,len(v)))
        for bone, pairs in weights.items():
            if not bone.endswith(side) or not bone.startswith(('upperarm','lowerarm','wrist','finger','metacarpal')):
                continue
            data = np.array(pairs)
            ids = data[:,0].astype(int)
            (arm if bone.startswith('upperarm') else forearm)[ids] += data[:,1]
            if bone.startswith(('wrist','finger','metacarpal')):
                hand[ids] += data[:,1]
        a = joint(v, 'upperarm01'+side)
        b = joint(v, 'lowerarm01'+side)
        c = joint(v, 'wrist'+side)
        start = np.array([sign*.29,.57,.95])
        elbow = np.array([sign*.535,.22,1.125 if officer else .94+sign*.11])
        wrist = np.array([sign*.16,.30,1.51+sign*.14] if officer else [sign*.58,.078,1.39+sign*.11])
        if stroke:
            # Left and right elbows/wrists are independent. Rotate the weighted
            # forearms with the hands so the fingers follow the new line.
            e, w = stroke(sign)
            elbow, wrist = np.array(e), np.array(w)
        upper = start + rotate(v-a, b-a, elbow-start) * (np.linalg.norm(elbow-start)/np.linalg.norm(b-a))
        lower = elbow + rotate(v-b, c-b, wrist-elbow) * (np.linalg.norm(wrist-elbow)/np.linalg.norm(c-b))
        if stroke:
            # Preserve the wrist joint as the hand tapers into longer digits.
            lower += (wrist-lower)*(.24*hand[:,None])
        posed += (upper-body)*arm[:,None] + (lower-body)*forearm[:,None]
        swing += (arm+forearm)*smooth((abs(x)-1.45)/2.55)
    # A continuous scale mantle grows lighter towards its scalloped rim.
    # The officer retains a fitted uniform for identification.
    accent = rgb(fabric)
    if officer:
        garment = mix(rgb('122735'), accent, smooth((1.24-abs(x))/.32))
        skin_mask = np.maximum(hand, smooth((neck-.58)/.1))
        scales = np.zeros_like(t)
    else:
        rim = .79 + .13 * np.sin(abs(x)*2.09) - .05*abs(x)
        scales = (1-smooth((t-rim)/.065))*smooth((1.68-abs(x))/.38)
        skin_mask = 1-scales
        garment = mix(accent*.72,accent*1.08,smooth(t+.03))
        garment = mix(garment, rgb('c1ae72'), .74*np.exp(-((t-rim+.015)/.041)**2))
    texture = np.column_stack([np.arctan2(x,dz*1.35),t,scales])
    tone = np.tile(rgb(skin), (len(v),1))
    # Paint in anatomical space so colour follows each shape key.
    u = abs(x)
    h = y - eye[1]
    front = smooth((z-eye[2]+.3)/.36)
    def spot(cx, cy, rx, ry):
        return np.exp(-((u-cx)/rx)**2 - ((h-cy)/ry)**2)*front
    tone = mix(tone,rgb('ad5042'),.32*spot(.39,-.27,.21,.14))
    tone = mix(tone,rgb('451f23'),.27*spot(.3,.04,.23,.12))
    tone = mix(tone,rgb('301d19'),.65*spot(.09,y[343]-eye[1]+.055,.084,.033))
    lip = y[468]-eye[1]
    tone = mix(tone,rgb('943f40'), .71*np.exp(-((h-lip)/.092)**4-(u/.242)**4)*front)
    tone = mix(tone,rgb('391e20'), .81*spot(0,lip-.006,.255,.02))
    tone = mix(tone,rgb('4a2f29'),.21*spot(.32,.16,.175,.065))
    if beard:
        line = lip-.089 + .55*u + .14*smooth((u-.44)/.1)
        coverage = np.maximum(smooth((line-h)/.08),spot(.11,lip+.093,.16,.046))
        tone = mix(tone,rgb(beard),coverage*smooth((z-eye[2]+.61)/.3)*smooth((h+1.24)/.27)*.82)
    tone *= (1-.29*spot(0,-1.04,.62,.28))[:,None]
    colors = mix(garment, tone, skin_mask)
    # No geometry below the waist. Sleeves and hands are retained in full.
    keep = ((t > -.04) | (abs(x)>2.1)) & (y>waist-2.8)
    # Intersect the forehead with the two brow arcs. Recompute on each
    # shape variation to avoid clipping or floating trims.
    points = []
    for side in [-1, 1]:
        for u in np.linspace(0, 1, 10):
            points.append([side*(.023+u*.081),.979+.011*np.sin(u*3.25)-u**3*.006])
    brow = []
    tri = posed[faces[:,[0,1,2,0,2,3]].reshape(-1,3)]
    tri = tri[(tri[:,:,2].min(1)>1.31)&(tri[:,:,1].min(1)>.88)]
    a,b,c = tri.transpose(1,0,2)
    mat = np.stack((b[:,:2]-a[:,:2], c[:,:2]-a[:,:2]),axis=2)
    for pt in points:
        uv = np.einsum('ijk,ik->ij',np.linalg.pinv(mat),pt-a[:,:2])
        hit = (uv.min(1)>=-1.e-6) & (uv.sum(1)<=1.000001)
        z = a[:,2]+uv[:,0]*(b[:,2]-a[:,2])+uv[:,1]*(c[:,2]-a[:,2])
        brow.append([*pt,float(z[hit].max())+.0005])
    return posed, colors, swing, keep, np.round(brow,5).tolist(), texture


def encode(a):
    return base64.b64encode(a.tobytes()).decode()


female = shape('caucasian-female')
male = shape('caucasian-male')
models = [
    bake(female,'c58c71','207967',None),
    bake(.8*shape('african-female')+.2*female,'774532','b05b42',None),
    bake(.54*shape('asian-female')+.46*female,'ceab8d','435796',None),
    bake(male,'ac7658','2d587b','412c21'),
    bake(.75*shape('african-male')+.25*male,'653c2c','4e713b','b3aba0'),
    bake(.66*male+.34*female,'ae7553','203554',None,True),
]
mask = np.logical_and.reduce([m[3] for m in models])
quads = faces[mask[faces].all(axis=1)]
ids, inverse = np.unique(quads,return_inverse=True)
tri = inverse.reshape(-1,4)[:,[0,1,2,0,2,3]].astype('<u2')
data = {'indices':encode(tri),'models':[]}
for points, colors, swing, _, brow, texture in models:
    xyz = np.rint(points[ids]*12000).astype('<i2')
    rgba = np.column_stack((colors[ids],swing[ids]*255)).clip(0,255).astype('u1')
    uv = np.rint(texture[ids]*4096).astype('<i2')
    data['models'].append([encode(xyz), encode(rgba), brow, encode(uv)])
# Store just the vertices whose positions change with the new stroke.
# The six existing residents keep their original UVs, colors and poses.
strokes = {
    'Sunfin': (3, male, lambda s: (
        [s*.49,.26,.84+s*.13], [s*.37,.19,1.32+s*.13])),
    'Lionfish': (2, .54*shape('asian-female')+.46*female, lambda s: (
        [s*.65,.38,.89], [s*1.01,.21,1.12+s*.16])),
    'Moonveil': (1, .8*shape('african-female')+.2*female, lambda s: (
        [s*.53,.36,.65], [s*.63,.18,.17+s*.09])),
}
data['strokes'] = {}
for name, (index, source, stroke) in strokes.items():
    posed = bake(source, 'ffffff', 'ffffff', None, stroke=stroke)[0]
    changed = np.flatnonzero(np.any(abs(posed[ids]-models[index][0][ids]) > .00004, axis=1))
    rows = np.column_stack([changed, np.rint(posed[ids[changed]]*12000)])
    assert rows.min() >= -32768 and rows.max() <= 32767
    data['strokes'][name] = encode(rows.astype('<i2'))
# Shared two-joint skin weights. All shapes use the same vertex order.
# The elbow inherits the shoulder, so its weights are also in channel 0.
arms = np.zeros((len(base), 2))
for bone, pairs in weights.items():
    if not bone.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal')):
        continue
    for vertex, weight in pairs:
        arms[vertex, 0] += weight
        if not bone.startswith('upperarm'):
            arms[vertex, 1] += weight
data['arms'] = encode(np.rint(arms[ids].clip(0, 1)*255).astype('u1'))
out = Path(__file__).resolve().parents[1]/'lib'/'merfolk.js'
out.write_text('// Generated by tools/bake_merfolk.py. CC0 source credits in docs/merfolk/SOURCES.md.\nconst MER_MESH = '+json.dumps(data)+';\n')
print(len(ids), 'vertices,', len(quads)*2,'triangles per swimmer')
