"""Export a posed, named, textured GLB without a graphics context."""
import io
import json
import math
import struct
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image

def export(binary,project,key,branch,frame):
    data=subprocess.check_output([str(binary),'mesh',str(branch),str(frame)])
    nv,nt,*camera=struct.unpack_from('<II7f',data)
    vertices=np.frombuffer(data,dtype='<f4',count=8*nv,offset=36).reshape(-1,8)
    faces=np.frombuffer(data,dtype='<i4',count=5*nt,offset=36+nv*32).reshape(-1,5)
    def yup(v):
        v=np.asarray(v)
        return np.stack([v[...,0],v[...,2],-v[...,1]],axis=-1)
    positions=np.ascontiguousarray(yup(vertices[:,:3]),dtype='<f4')
    normals=np.ascontiguousarray(yup(vertices[:,3:6]),dtype='<f4')
    # The animation has collapsed tips while a strip is flat. Omit these zero-area
    # faces from the interchange pose and supply unit normals at tiny pole caps.
    va,vb,vc=(positions[faces[:,i]] for i in range(3))
    geometric=np.cross(vb-va,vc-va)
    faces=faces[np.einsum('ij,ij->i',geometric,geometric)>1e-20]
    lengths=np.linalg.norm(normals,axis=1)
    good=lengths>1e-7
    normals[good]/=lengths[good,None]
    normals[~good]=[0,1,0]
    uv=np.ascontiguousarray(vertices[:,6:8]*[1/16,-1/16]+.5,dtype='<f4')
    blob=bytearray()
    doc={'asset':{'version':'2.0','generator':'Counterform / Slats final'},'scene':0,
         'scenes':[{'name':f'{key} / frame {frame}','nodes':[]}],'nodes':[],'meshes':[],'accessors':[],
         'bufferViews':[],'materials':[],'images':[],'textures':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]}
    def buffer_view(raw,target=None):
        blob.extend(b'\0'*(-len(blob)%4))
        desc={'buffer':0,'byteOffset':len(blob),'byteLength':len(raw)}
        if target:desc['target']=target
        blob.extend(raw)
        doc['bufferViews'].append(desc)
        return len(doc['bufferViews'])-1
    def accessor(array,component,kind,target,bounds=False):
        desc={'bufferView':buffer_view(array.tobytes(),target),'componentType':component,'count':len(array),'type':kind}
        if bounds:desc.update(min=array.min(axis=0).tolist(),max=array.max(axis=0).tolist())
        doc['accessors'].append(desc)
        return len(doc['accessors'])-1
    mat_names={1:'Chevron / counterproof',2:'Oxide verso',3:'Cut paper edge',4:'Die / roundel',
        5:'Indigo reverse',6:'Blue gusset',7:'Carbon blanket',9:'Well lining',10:'Substrate',
        11:'Striped pull-tab',12:'Blanket return',13:'East stock / offset counterproof'}
    faces=faces.copy()
    if frame>=243:
        faces[(faces[:,3]==1)&((faces[:,4]%2)==1),3]=13
    mat_index={}
    for mat in sorted(set(int(v) for v in faces[:,3])):
        size=2048 if mat in (1,2,4,7,12,13) else 768
        rgb=subprocess.check_output([str(binary),'plate',str(branch),str(frame),str(mat),str(size)])
        im=Image.frombytes('RGB',(size,size),rgb)
        texture=io.BytesIO()
        im.save(texture,format='JPEG',quality=93,subsampling=0)
        idx=len(doc['images'])
        doc['images'].append({'name':mat_names[mat],'bufferView':buffer_view(texture.getvalue()),'mimeType':'image/jpeg'})
        doc['textures'].append({'sampler':0,'source':idx})
        mat_index[mat]=len(doc['materials'])
        doc['materials'].append({'name':mat_names[mat],'doubleSided':True,'pbrMetallicRoughness':{
            'baseColorTexture':{'index':idx},'metallicFactor':0,'roughnessFactor':.87}})
    parts={}
    for mat,part in np.unique(faces[:,3:5],axis=0):
        mat,part=int(mat),int(part)
        if part<150 and mat in (1,2,3,13):name=f'Stock {part//2:02d} / '+('east' if part%2 else 'west')
        elif part==204:name='Returned printing blanket'
        elif 230<=part<245:name=f'Slat {part-229:02d}'
        elif part>=250:name=f'Pull tab {part-249}'
        else:name={200:'Carbon blanket',201:'Die cut / inner edge',202:'Bed',204:'Turned blanket'}.get(part,'Bed')
        indices=faces[(faces[:,3]==mat)&(faces[:,4]==part),:3].astype('<u4').ravel()
        parts.setdefault(name,[]).append((mat_index[mat],indices))
    def node(desc):
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append(desc)
    for name,pieces in parts.items():
        used=np.unique(np.concatenate([indices for _,indices in pieces]))
        pivot=positions[used].mean(axis=0)
        attr={'POSITION':accessor(positions[used]-pivot,5126,'VEC3',34962,True),
              'NORMAL':accessor(normals[used],5126,'VEC3',34962),
              'TEXCOORD_0':accessor(uv[used],5126,'VEC2',34962)}
        primitives=[]
        for material,indices in pieces:
            local=np.searchsorted(used,indices).astype('<u4')
            primitives.append({'attributes':attr,'indices':accessor(local,5125,'SCALAR',34963),'material':material})
        node({'name':name,'mesh':len(doc['meshes']),'translation':pivot.tolist()})
        doc['meshes'].append({'name':name,'primitives':primitives})
    eye,at=yup(camera[:3]),yup(camera[3:6])
    forward=at-eye;forward/=np.linalg.norm(forward)
    right=np.cross(forward,[0.,1.,0.]);right/=np.linalg.norm(right)
    matrix=np.eye(4);matrix[:3,:3]=np.column_stack((right,np.cross(right,forward),-forward));matrix[:3,3]=eye
    doc['cameras']=[{'name':'Taking lens','type':'perspective','perspective':{'aspectRatio':16/9,'yfov':2*math.atan(9/(32*camera[6])),'znear':.01,'zfar':150}}]
    node({'name':'Taking lens','camera':0,'matrix':matrix.T.ravel().tolist()})
    light=yup([-4.65,-3.32,6.75]);light=light/np.linalg.norm(light)
    right=np.cross([0.,1.,0.],light);right/=np.linalg.norm(right)
    matrix=np.eye(4);matrix[:3,:3]=np.column_stack((right,np.cross(light,right),light))
    matrix[:3,3]=light*12
    doc['extensionsUsed']=['KHR_lights_punctual']
    doc['extensions']={'KHR_lights_punctual':{'lights':[{'name':'Raking key','type':'directional','intensity':2.6}]}}
    node({'name':'Raking key','matrix':matrix.T.ravel().tolist(),'extensions':{'KHR_lights_punctual':{'light':0}}})
    blob.extend(b'\0'*(-len(blob)%4))
    doc['buffers']=[{'byteLength':len(blob)}]
    scene=json.dumps(doc,separators=(',',':')).encode()
    scene+=b' '*(-len(scene)%4)
    path=project/'poses'/f'{key}-{frame:03d}.glb';path.parent.mkdir(exist_ok=True)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(scene)+len(blob))+struct.pack('<I4s',len(scene),b'JSON')+scene+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
    print(path,flush=True)
