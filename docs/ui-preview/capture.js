const { chromium } = require('playwright');
const API='https://menu-go-be-beach-test.up.railway.app/api';
const names={Burgers:['Zakkum Burger','Chicken Burger','Cheeseburger','Veggie Burger'],ColdDrinks:['Limonata','Ice Tea','Kola','Soda','Ayran'],HotDrinks:['Türk Kahvesi','Çay'],Snacks:['Patates Kızartması'],Beer:['Efes Pilsen'],Sandawichs:['Karışık Tost']};
let id=1; const menu=[];
for(const [c,l] of Object.entries(names)) for(const n of l) menu.push({id:id++,name:n,description:'Günlük taze hazırlanır, yanında garnitür ile servis edilir.',price:60+id*15,category:c});
const mk=(i,st,note,tc)=>({id:i,status:st,note,tableCode:tc,totalAmount:390,createdAt:'2026-11-29T10:15:00Z',updatedAt:'2026-11-29T10:15:00Z',items:[{id:1,productId:1,productName:'Zakkum Burger',unitPrice:195,quantity:2,lineTotal:390}]});
const orders=[mk(41,'NEW','Soğansız lütfen','12'),mk(40,'PREPARING',null,null),mk(39,'READY',null,'3'),mk(38,'DELIVERED',null,null),mk(37,'CANCELLED','Vazgeçti',null),mk(36,'NEW',null,null)];
orders[1].items.push({id:2,productId:5,productName:'Limonata',unitPrice:85,quantity:1,lineTotal:85});
const sizes=[['mobile',390,844],['tablet',768,1024],['laptop',1440,900],['wide',1920,1080]];
(async()=>{
 const b=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell'});
 const res=[];
 for(const [nm,w,h] of sizes){
  const ctx=await b.newContext({viewport:{width:w,height:h}}); const p=await ctx.newPage();
  await p.route(API+'/**',r=>{const u=r.request().url(),m=r.request().method();
    const j=o=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'http://localhost:8080','access-control-allow-credentials':'true'},body:JSON.stringify(o)});
    if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:{'access-control-allow-origin':'http://localhost:8080','access-control-allow-credentials':'true','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
    if(u.includes('/menu/beach')) return j(menu);
    if(u.includes('/auth/csrf')) return j({token:'t'});
    if(u.includes('/orders')&&m==='GET') return j({content:orders,page:0,size:20,totalElements:6,totalPages:1});
    if(u.includes('/orders')&&m==='POST') return j({...orders[0],id:42,totalAmount:410});
    j({});});
  const shot=async(n)=>{ const ov=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    const small=await p.evaluate(()=>[...document.querySelectorAll('button,a,input,select,textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<44-0.5||r.width<44-0.5)&&!(e.tagName==='A'&&e.closest('.footer'))}).map(e=>(e.textContent||e.id||e.tagName).trim().slice(0,20)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)));
    res.push({n:`${n}-${nm}`,overflow:ov,small});
    await p.screenshot({path:`/app/docs/ui-preview/${n}-${nm}.png`,fullPage:true}); };
  await p.goto('http://localhost:8080/menu/beach'); await p.waitForSelector('.product-card'); await shot('01-menu');
  await p.click('.cart-add >> nth=0'); await p.click('.cart-add >> nth=0'); await p.click('.cart-add >> nth=2');
  await p.fill('#order-note','Soğansız lütfen'); await shot('02-cart'); await p.screenshot({path:`/app/docs/ui-preview/02-cart-${nm}-viewport.png`}); await p.evaluate(()=>document.getElementById('cart').scrollIntoView()); await p.screenshot({path:`/app/docs/ui-preview/02-cart-${nm}-viewport-scrolled.png`});
  await p.click('.submit-order'); await p.waitForSelector('.order-success'); await shot('03-order-confirmation');
  await p.goto('http://localhost:8080/admin/login'); await p.waitForSelector('form'); await shot('04-admin-login');
  await p.goto('http://localhost:8080/admin/orders'); await p.waitForSelector('.order-card'); await shot('05-admin-orders');
  await p.goto('http://localhost:8080/admin/product-control'); await p.waitForSelector('.item-row'); await shot('06-admin-products');
  await p.goto('http://localhost:8080/menu/create'); await p.waitForSelector('form'); await shot('07-admin-product-form');
  await ctx.close();
 }
 // state: error + empty on mobile
 const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
 await p.route(API+'/**',r=>r.fulfill({status:500,body:'{}',headers:{'access-control-allow-origin':'*'}}));
 await p.goto('http://localhost:8080/menu/beach'); await p.waitForSelector('.alert-error'); await p.screenshot({path:'/app/docs/ui-preview/08-error-state-mobile.png'});
 await b.close();
 console.log(JSON.stringify(res,null,1));
})();
