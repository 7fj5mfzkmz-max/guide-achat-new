'use strict';
/* Quiz Smartphones : cases à cocher multiples, aucun défilement au clic, résultats encadrés et triés,
   sur ordinateur et mobile, avec et sans « Réduire les animations »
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
   assert.equal(await zone.locator('.sg-pf:visible').count(),5,label+' : les cinq profils doivent être visibles');
   assert.match(await page.locator('#sg-progress').innerText(),/Aucune case/);
   await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';});
   // Le profil ne coche aucune case.
   await zone.locator('.sg-pf-etudiant').click();
   assert.equal(await zone.locator('.sg-pf-etudiant').getAttribute('aria-pressed'),'true');
   assert.match(await page.locator('#sg-progress').innerText(),/Aucune case/,label+' : le profil ne coche rien');
   assert.ok(await page.locator('.sg-res-wait').isVisible(),label+' : invitation à cocher une case');
   // Budget : une valeur ; la page ne défile pas au clic.
   await page.click('#sg-btn-prix');
   const y0=await page.evaluate(()=>scrollY);
   await page.locator('#sg-opts-prix [data-opt="eur500"]').evaluate(b=>b.click());
   await page.waitForTimeout(250);
   assert.ok(Math.abs(await page.evaluate(()=>scrollY)-y0)<=40,label+' : un clic ne doit pas faire défiler la page');
   assert.match(await page.locator('#sg-progress').innerText(),/^1 case cochée/,label+' : progression');
   // Taille : plusieurs réponses, aucune n’en retire une autre.
   await page.click('#sg-btn-taille');
   await page.click('#sg-opts-taille [data-opt="compact"]');
   await page.click('#sg-opts-taille [data-opt="moyen"]');
   assert.equal(await page.locator('#sg-opts-taille [aria-pressed="true"]').count(),2,label+' : deux tailles cochées');
   assert.equal(await page.locator('#sg-opts-prix [aria-pressed="true"]').count(),1,label+' : le budget reste coché');
   assert.match(await page.locator('#sg-status-taille').innerText(),/Compact.*Moyen/);
   // Résultats : le meilleur encadré, puis quatre autres du moins cher au plus cher.
   assert.ok(await page.locator('.sg-rc.is-best').isVisible(),label+' : meilleur choix encadré');
   assert.equal(await page.locator('#sg-result .sg-rc').count(),5,label+' : cinq résultats');
   const prix=(await page.locator('.sg-rc-list .sg-rc-price').allTextContents()).map(t=>/(\d[\d\s\u202f]*) €/.test(t)?Number(t.replace(/[^\d]/g,'')):Infinity);
   assert.deepEqual(prix,prix.slice().sort((x,y)=>x-y),label+' : autres options par prix croissant');
   assert.match(await page.locator('.sg-rc.is-best .sg-fit').innerText(),/Budget[\s\S]*Taille/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' : débordement horizontal');
   // Un budget plus bas laisse les modèles plus chers proposés, signalés.
   await page.click('#sg-opts-prix [data-opt="eur200"]');
   assert.equal(await page.locator('#sg-opts-prix [aria-pressed="true"]').count(),1,label+' : une seule valeur de budget');
   assert.ok(await page.locator('#sg-result .sg-rc-over').count()>0,label+' : modèle au-dessus du budget signalé');
   const motion = await page.locator('.sg-quiz-bar').evaluate(el=>({duration:parseFloat(getComputedStyle(el,'::after').transitionDuration),lite:document.documentElement.classList.contains('fx-lite')}));
   assert.equal(motion.duration < 0.001, reducedMotion==='reduce' || motion.lite, label+' : animation de progression');
   await page.locator('#sg-result').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
   await page.waitForSelector('#sg-compat',{state:'hidden',timeout:3000});
   await page.click('.sg-rc.is-best .sg-res-more summary');
   assert.ok(await page.locator('.sg-res-more .sg-specs').isVisible(),label+' : fiche détaillée');
   await page.click('#sg-reset');
   assert.ok(await page.locator('.sg-res-wait').isVisible(),label+' : « Recommencer » doit vider le résultat');
   assert.equal(await page.locator('#sg-zone-criteres [aria-pressed="true"]').count(),0,label+' : tout est décoché');
   assert.deepEqual(errors,[]);
   console.log('OK : quiz Smartphones, '+label);await ctx.close();
  }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
