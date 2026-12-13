const GAS_WEBAPP_URL = process.env.GAS_WEBAPP_URL || process.env.APPS_SCRIPT_API_URL || "https://script.google.com/macros/s/AKfycbxS7qsrAl1uX8JvBOu3o7Y_dmh8NIpeUnFGucO6JztcRsgyzAF_8lr1cv5pGkgpbcr1/exec";
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method==='OPTIONS') return res.status(204).end();
 if(req.method!=='POST') return res.status(405).json({success:false,message:'POST required'});
 const secret=process.env.SPO_API_SECRET;
 if(!secret) return res.status(500).json({success:false,message:'Missing SPO_API_SECRET'});
 try {
   const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if(!body || typeof body.action!=='string' || !Array.isArray(body.args)) return res.status(400).json({success:false,message:'Invalid request'});
   const upstream=await fetch(GAS_WEBAPP_URL,{method:'POST',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:body.action,args:body.args,token:body.token,gatewaySecret:secret})});
   const raw=await upstream.text();
   let data; try {data=JSON.parse(raw);} catch {return res.status(502).json({success:false,message:'Apps Script did not return JSON. Check deployment and doPost.'});}
   return res.status(upstream.ok?200:502).json(data);
 } catch(err){return res.status(502).json({success:false,message:'Google Apps Script connection error'});}
}
