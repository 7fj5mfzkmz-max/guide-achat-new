'use strict';
/* Quiz Smartphones : le parcours doit fonctionner sur ordinateur et mobile, avec et sans « Réduire les animations »
   (avec ce réglage, les questions disparaissaient : régression à ne plus laisser passer). */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('404');}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{});
  for(const [width,reducedMotion] of [[1280,'no-preference'],[1280,'reduce'],[390,'no-preference'],[390,'reduce']]){
   const label=width+' px, animations '+(reducedMotion==='reduce'?'réduites':'normales');
   const ctx=await browser.newContext({locale:'fr-FR',viewport:{width,height:900},reducedMotion}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/smartphones.html');
   await page.waitForSelector('.sg-mois-go');
   const motionButton=page.locator('.sg-motion');
   if(reducedMotion==='reduce'){
    assert.equal(await motionButton.isVisible(),false);
    assert.equal(await page.locator('.sg-lava.is-running').count(),0);
   }else{
    await page.waitForSelector('.sg-hero .sg-lava.is-running');
    await motionButton.click();
    assert.equal(await page.locator('.sg-lava.is-running').count(),0);
    await motionButton.click();
    await page.waitForSelector('.sg-hero .sg-lava.is-running');
   }
   await page.click('#sg-tab-criteres');
   const zone=page.locator('#sg-zone-criteres');
   assert.ok(await zone.locator('.sg-panel:visible').count()===1,label+' : une question doit être ouverte');
   assert.ok(await zone.locator('.sg-opt:visible').count()>=5,label+' : les choix de profil doivent être visibles');
   assert.match(await page.locator('#sg-progress').innerText(),/critères/);
   await zone.locator('.sg-pf-etudiant').click();
   assert.match(await page.locator('#sg-progress').innerText(),/^1 réponse sur \d+ critères/,label+' : progression');
   await page.locator('#sg-step-profil [data-skip]').click();
   assert.ok(await page.locator('#sg-panel-prix').isVisible(),label+' : la question du budget doit s’ouvrir');
   await page.locator('#sg-opts-prix .sg-opt').nth(3).click();
   assert.ok(await page.locator('#sg-result').isVisible(),label+' : le résultat doit apparaître');
   assert.match(await page.locator('#sg-result').innerText(),/compatible/i);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' : débordement horizontal');
   assert.match(await page.locator('.sg-reasons').innerText(),/Pourquoi ce résultat/);
   assert.match(await page.locator('[data-edit="prix"]').innerText(),/500/);
   const motion = await page.locator('.sg-quiz-bar').evaluate(el=>({duration:parseFloat(getComputedStyle(el,'::after').transitionDuration),lite:document.documentElement.classList.contains('fx-lite')}));
   assert.equal(motion.duration < 0.001, reducedMotion==='reduce' || motion.lite, label+' : animation de progression');
   await page.locator('#sg-result').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
   await page.waitForSelector('#sg-compat',{state:'hidden',timeout:3000});
   await page.click('.sg-res-more summary');
   assert.ok(await page.locator('.sg-res-more .sg-specs').isVisible(),label+' : fiche détaillée');
   assert.ok(await page.locator('#sg-compat').isHidden(),label+' : raccourci masqué sur la fiche');
   await page.click('[data-edit="prix"]');
   assert.ok(await page.locator('#sg-panel-prix').isVisible(),label+' : retour au budget');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'sg-btn-prix');
   await page.click('#sg-opts-prix [data-opt="eur400"]');
   assert.match(await page.locator('[data-edit="prix"]').innerText(),/400/);
   assert.match(await page.locator('[data-edit="profil"]').innerText(),/Étudiant/);
   await page.click('#sg-reset');
   assert.ok(!(await page.locator('#sg-result').isVisible()),label+' : « Recommencer » doit vider le résultat');
   assert.deepEqual(errors,[]);
   console.log('OK : quiz Smartphones, '+label);await ctx.close();
  }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
