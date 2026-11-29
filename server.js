// Minimal Node.js + MongoDB demo app (DevOps Assignment 2)
const http = require('http');
const { MongoClient } = require('mongodb');

const db = new MongoClient(process.env.MONGO_URI).db();  // connects automatically on first use

// Find out which EC2 instance this is (instance metadata, IMDSv2)
let instanceId = 'unknown';
const meta = 'http://169.254.169.254/latest'; //spcial link-local address
fetch(`${meta}/api/token`, { method: 'PUT', headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '300' } })
  .then((r) => r.text())
  .then((token) => fetch(`${meta}/meta-data/instance-id`, { headers: { 'X-aws-ec2-metadata-token': token } })) //sends token to X-aws-ec2-metadata-token header and asks for this machine's instance ID
  .then((r) => (r.ok ? r.text() : 'unknown')) //if requests work, it'll read the ID otherwise unknown 
  .then((id) => (instanceId = id)) //save results in the variable
  .catch(() => {}); //quietly ignore errors. No crash when run outside

http.createServer(async (req, res) => {
  if (req.url === '/health') return res.end('OK');        // load balancer health check
  if (req.url !== '/') return res.writeHead(404).end();   // ignore /favicon.ico etc.

  console.log(new Date().toISOString(), instanceId, req.url);  // request log
  let visits = 'database unavailable';
  try {
    const doc = await db.collection('visits').findOneAndUpdate(
      { _id: 'counter' }, { $inc: { count: 1 } }, { upsert: true, returnDocument: 'after' });
    visits = doc.count;
  } catch {}
  res.end(`Hello from ${instanceId} - total visits: ${visits}`);
}).listen(process.env.PORT || 3000);
