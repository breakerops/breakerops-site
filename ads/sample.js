// Made-up sample data. This repo is public: never put a real client's numbers here.
var WEEKS=['Oct 25','Nov 1','Nov 8','Nov 15','Nov 22','Nov 29','Dec 6','Dec 13'];
var NAMES={g:'Google',c:'ChatGPT',m:'Microsoft'};
var CLIENTS=[
{id:'cedar',name:'Cedar Auto Repair',trade:'Auto shop',
 g:{spend:[160,165,165,160,155,155,155,160],clicks:[22,23,22,23,23,24,24,25],calls:[1,2,1,1,1,2,2,2],forms:[0,1,0,1,1,0,1,1]},
 c:{spend:[160,160,165,155,160,150,160,155],clicks:[21,22,23,22,24,23,25,24],calls:[1,1,1,2,1,1,2,2],forms:[1,0,0,0,1,1,1,1]},
 m:{spend:[155,160,160,160,155,155,155,155],clicks:[21,21,22,23,22,23,24,25],calls:[1,1,2,2,1,1,2,2],forms:[0,1,0,0,1,1,0,1]},
 log:[['Dec 9','g','Moved budget from oil changes to brake repair ads','They brought in leads for less than any other ad.'],['Dec 2','c','Rewrote the ad to lead with same week visits','It matches what people were asking for.'],['Nov 24','m','Blocked searches for mechanic jobs and classes','People looking for work were using up clicks.'],['Nov 17','c','Sent ads to the brake repair page, not the homepage','Visitors were leaving before they found the phone number.'],['Nov 3','g','Paused the car wash ads','Two weeks of spend and no leads.']]},
{id:'northline',name:'Northline Electric',trade:'Electrician',
 g:{spend:[170,175,175,170,180,185,185,190],clicks:[40,41,39,40,37,35,34,33],calls:[3,3,3,3,2,2,2,1],forms:[1,1,1,1,1,0,1,1]},
 c:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 m:{spend:[170,170,175,170,180,185,190,190],clicks:[39,39,39,41,38,34,33,32],calls:[3,3,3,3,2,2,1,2],forms:[1,1,1,1,0,1,1,0]},
 log:[['Dec 10','g','Lowered bids on panel upgrade searches','A new competitor pushed the price of those clicks up.'],['Dec 8','m','Wrote a new ad about outdoor lighting','The old one had been running for two months.'],['Dec 1','g','Added EV charger ads','Testing a service with less competition.']]},
{id:'harbor',name:'Harbor Plumbing',trade:'Plumber',
 g:{spend:[520,515,530,525,570,580,575,585],clicks:[64,63,66,65,77,80,80,83],calls:[7,6,7,8,8,8,9,10],forms:[1,2,1,1,2,2,2,2]},
 c:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 m:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 log:[['Dec 4','g','Split water heater ads into their own group','They were sharing a budget with drain cleaning.'],['Nov 16','g','Raised the weekly budget by $45','Leads were steady and there was room for more.']]},
{id:'summit',name:'Summit Roofing',trade:'Roofer',
 g:{spend:[340,345,340,350,335,330,325,320],clicks:[29,30,28,31,27,24,24,22],calls:[2,2,3,3,2,1,1,1],forms:[1,1,1,1,1,1,0,1]},
 c:{spend:[340,345,345,345,335,330,325,320],clicks:[28,29,28,29,26,24,23,22],calls:[2,2,2,2,1,2,1,1],forms:[1,0,2,1,0,0,1,1]},
 m:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 log:[['Dec 8','g','Moved budget from replacement to repair ads','Fewer people look for a full roof in winter.'],['Dec 3','c','Changed the ad to lead with leak repair','It is what people ask about this time of year.'],['Nov 20','g','Cut the weekly budget by $15','Searches are down for the season.']]},
{id:'maple',name:'Maple Heating and Air',trade:'HVAC',
 g:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 c:{spend:[250,255,255,260,265,270,275,280],clicks:[35,36,36,37,41,43,45,46],calls:[3,2,3,4,4,4,5,5],forms:[0,1,1,1,1,2,1,2]},
 m:{spend:[250,250,255,260,265,270,275,275],clicks:[35,35,36,37,41,43,45,46],calls:[2,3,3,3,4,5,6,5],forms:[1,0,1,1,1,0,1,2]},
 log:[['Dec 5','c','Added an ad about uneven heat','It came up often as the weather turned.'],['Dec 3','m','Turned on furnace repair ads for evenings','Most no heat searches come after work.'],['Nov 18','m','Moved the AC budget to heating','The season changed.']]},
{id:'lakeside',name:'Lakeside Garage Doors',trade:'Garage doors',
 g:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 c:{spend:[280,280,285,280,285,280,285,285],clicks:[41,42,40,43,42,41,43,44],calls:[4,3,4,4,4,4,4,4],forms:[1,1,0,1,1,1,1,1]},
 m:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 log:[['Dec 7','c','Wrote a second ad about broken springs','Testing which service gets more calls.']]}
];
// Totals for weeks a up to (not including) b. ch is 'g', 'c', 'm' or 'all'.
function totals(cl,ch,a,b){
 var t={spend:0,clicks:0,calls:0,forms:0};
 (ch==='all'?['g','c','m']:[ch]).forEach(function(k){for(var i=a;i<b;i++)for(var m in t)t[m]+=cl[k][m][i];});
 t.leads=t.calls+t.forms;t.cpl=t.leads?t.spend/t.leads:null;return t;
}
// A client needs a look when leads fall, or cost per lead rises, by 20% or more against the 4 weeks before.
function check(cl){
 var n=totals(cl,'all',4,8),p=totals(cl,'all',0,4),why=[];
 var dl=(n.leads-p.leads)/p.leads,dc=(n.cpl-p.cpl)/p.cpl;
 if(dl<=-.2)why.push('Leads down '+Math.round(-dl*100)+'%');
 if(dc>=.2)why.push('Cost per lead up '+Math.round(dc*100)+'%');
 return {now:n,prev:p,why:why};
}
function usd(n){return n==null?'None yet':'$'+Math.round(n).toLocaleString('en-US');}
