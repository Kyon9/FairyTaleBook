const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const root = __dirname;
const args = process.argv.slice(2);
const requested = args.find(x => /^\d+$/.test(x));
const port = requested ? Number(requested) : 4186;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
const server = http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
  let file;
  try {
    const route=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(!/^\/(?:$|index\.html$|reader\.css$|mark\.svg$|(?:src|vendor|art)\/[^/\\:]+$)/.test(route)){
      res.writeHead(404).end();return;
    }
    const localPath=route==='/'?'index.html':route==='/mark.svg'?'art/mark.svg':route.slice(1);
    file=path.join(root,localPath);
  } catch {res.writeHead(400).end();return;}
  fs.stat(file,(err,stat)=>{
    if(err||!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-cache'});
    if(req.method==='HEAD'){res.end();return;}
    fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  });
});
server.on('error',e=>{
  if(e.code==='EADDRINUSE'&&!requested){server.listen(0,'127.0.0.1');return;}
  console.error(e.message);process.exitCode=1;
});
server.on('listening',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/';
  console.log('纸间童话   '+url+'\nCtrl+C 关闭本地服务器。');
  if(args.includes('--open')&&process.platform==='win32'){
    spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,detached:true,stdio:'ignore'}).unref();
  }
});
server.listen(port,'127.0.0.1');

