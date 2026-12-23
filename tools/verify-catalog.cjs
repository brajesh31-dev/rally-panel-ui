const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'package.json'))),dirs=manifest.files.filter(d=>fs.existsSync(path.join(root,d,'package.json')));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),entries=[...html.matchAll(/<iframe[^>]+src="([^/]+)\/index\.html"/g)].map(m=>m[1]);
assert.deepEqual([...entries].sort(),[...dirs].sort(),'gallery/manifest mismatch');assert.equal(new Set(dirs).size,dirs.length);
const art=new Set();let files=0;
for(const d of dirs){const folder=path.join(root,d),p=JSON.parse(fs.readFileSync(path.join(folder,'package.json')));assert.equal(p.name,'@brajesh31-dev/rally-'+d);assert.equal(p.license,'MIT');
 for(const f of ['index.html','README.md','LICENSE','NOTICE.md','verify.cjs'])assert(fs.existsSync(path.join(folder,f)),d+' missing '+f);
 for(const file of Object.values(p.exports||{})){if(typeof file==='string'){assert(file.startsWith('./'));assert(fs.existsSync(path.join(folder,file)));}}
 assert.equal(Object.keys(p.dependencies||{}).length,0,'runtime dependencies require review');
 const imgs=fs.readdirSync(folder).filter(f=>f.endsWith('.webp'));assert(imgs.length,d+' missing original art');
 for(const img of imgs){const b=fs.readFileSync(path.join(folder,img));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');const h=crypto.createHash('sha256').update(b).digest('hex');assert(!art.has(h),'Repeated image data');art.add(h);files++;}
}
console.log(dirs.length+' verified manifest members; '+files+' original WebPs; exact gallery membership.');
