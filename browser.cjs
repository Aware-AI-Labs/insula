const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os')
;(async()=>{
const url=process.env.URL||'http://127.0.0.1:8793/'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true})
const page=await c.newPage()
const metrics={cpu:os.cpus()[0].model,browser:b.version(),viewport:'390x844 simulation',url}
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
await page.goto(url)
const ask=async q=>{await page.locator('form textarea').fill(q);await page.locator('form textarea').press('Enter');await page.locator('.a').last().waitFor({state:'attached'})}
for(const [country,title,n] of [['Japan','population',3],['Portugal','renewable electricity',4]]){
await ask('Plot '+country+' '+title)
await page.locator('svg').last().waitFor()
await page.waitForFunction(()=>document.querySelector('.a:last-child svg'))
const v=(await page.evaluate(()=>fetch('/data.json').then(r=>r.json()))).find(d=>d.country===country&&d.title.toLowerCase()===title).values
await ask('Add a '+n+' year moving average')
let panel=page.locator('.panel').last()
const mean=v.slice(-n).reduce((a,b)=>a+b[1],0)/n
const label=await panel.locator('output').innerText()
assert(label.includes(mean.toLocaleString('en-US',{maximumFractionDigits:2})))
assert((await panel.locator('a').getAttribute('href')).startsWith('https://api.worldbank.org/'))
const save=async name=>{const d=page.waitForEvent('download');await panel.getByText(name,{exact:true}).click();return (await d).path()}
let csv=fs.readFileSync(await save('CSV'),'utf8')
assert.equal(+csv.trim().split(',').at(-1),mean)
assert(fs.readFileSync(await save('SVG'),'utf8').includes('polyline'))
await ask('Build an interactive app')
let frame=page.frameLocator('iframe').last()
await frame.locator('input').fill('1')
await frame.locator('output').getByText('2011',{exact:false}).waitFor()
await ask('Make it purple')
await frame.locator('svg').waitFor()
await panel.getByText('Undo').click()
let file=await save('Download HTML')
let test=await c.newPage()

if(!await test.locator('input').count())await test.setContent(fs.readFileSync(file,'utf8'))
await test.locator('input').fill('2')
assert((await test.locator('output').innerText()).includes('2012'))
await test.close()
metrics[country]=label
console.log(country,label)
}
await page.locator('#reset').click();await page.waitForLoadState()
await page.selectOption('#search','off')
await ask('Plot Japan population')
assert((await page.locator('.a').last().innerText()).includes('off'))
await page.reload()
await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
for(let mode of ['cold','warm','offline']){
 if(mode==='offline'){await c.setOffline(true);await page.reload()}
 if(mode==='warm')await page.reload()
 await ask('What is the capital of Italy?')
 await page.waitForFunction(()=>document.querySelector('#state').textContent.includes('tokens/s')||document.querySelector('.a')?.textContent.includes('failed'),null,{timeout:180000})
 metrics[mode]=await page.locator('#state').innerText()
 metrics[mode+'Answer']=await page.locator('.a').innerText()
 console.log(mode,metrics[mode],metrics[mode+'Answer'])
 assert.match(metrics[mode+'Answer'],/Rome/i)
 assert.equal(await page.locator('svg').count(),0)
 if(mode==='warm')await page.screenshot({path:'demo.png'})
}
assert.deepEqual(errors,[])
fs.writeFileSync('browser.json',JSON.stringify(metrics,null,2))
}finally{await b.close()}
})()


