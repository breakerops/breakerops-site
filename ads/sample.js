// Made-up sample data. This repo is public: never put a real client's numbers here.
var WEEKS=['Oct 25','Nov 1','Nov 8','Nov 15','Nov 22','Nov 29','Dec 6','Dec 13'];
var NAMES={g:'Google',c:'ChatGPT',m:'Copilot + Bing'};
var CLIENTS=[
{id:'cedar',name:'Cedar Auto Repair',trade:'Auto shop',
 g:{spend:[200,205,200,195,195,195,190,200],clicks:[31,33,30,32,33,35,34,37],calls:[1,2,1,2,2,1,3,2],forms:[1,0,1,0,1,1,0,2]},
 c:{spend:[145,145,140,145,140,140,145,135],clicks:[14,13,16,15,18,16,21,19],calls:[1,1,2,1,1,2,1,3],forms:[0,0,0,1,0,0,1,1]},
 m:{spend:[140,135,140,135,135,130,135,130],clicks:[17,18,16,19,18,20,19,22],calls:[1,1,1,1,1,1,1,2],forms:[0,1,0,1,0,1,1,1]},
 log:[['Dec 9','g','Moved budget from oil changes to brake repair ads','They were bringing in more calls.'],['Dec 2','c','Rewrote the ad to lead with same week visits','It matches what people were asking for.'],['Nov 24','m','Blocked searches for mechanic jobs and classes','People looking for work were using up clicks.'],['Nov 17','c','Sent ads to the brake repair page, not the homepage','Visitors were leaving before they found the phone number.'],['Nov 3','g','Paused the car wash ads','Two weeks of spend and no leads.']]},
{id:'northline',name:'Northline Electric',trade:'Electrician',
 g:{spend:[200,200,200,200,210,215,220,220],clicks:[47,48,46,47,44,42,40,39],calls:[4,3,4,3,3,2,2,2],forms:[1,1,1,1,1,0,1,0]},
 c:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 m:{spend:[140,145,145,145,150,155,155,160],clicks:[32,31,33,32,30,29,27,27],calls:[3,2,3,3,2,1,2,1],forms:[1,1,0,1,0,1,0,1]},
 log:[['Dec 10','g','Lowered bids on panel upgrade searches','A new competitor pushed the price of those clicks up.'],['Dec 8','m','Wrote a new ad about outdoor lighting','The old one had been running for two months.'],['Dec 1','g','Added EV charger ads','Testing a service with less competition.']]},
{id:'harbor',name:'Harbor Plumbing',trade:'Plumber',
 g:{spend:[520,515,530,525,570,580,575,585],clicks:[64,63,66,65,77,80,80,83],calls:[7,6,7,8,8,8,9,10],forms:[1,2,1,1,2,2,2,2]},
 c:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 m:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 log:[['Dec 4','g','Split water heater ads into their own group','They were sharing a budget with drain cleaning.'],['Nov 16','g','Raised the weekly budget by $45','Leads were steady and there was room for more.']]},
{id:'summit',name:'Summit Roofing',trade:'Roofer',
 g:{spend:[410,415,410,415,400,395,385,380],clicks:[36,37,35,38,33,30,29,27],calls:[3,2,3,3,2,1,1,1],forms:[1,1,1,1,1,1,1,1]},
 c:{spend:[275,280,270,275,270,265,265,260],clicks:[21,23,20,22,19,20,17,16],calls:[2,2,2,2,1,1,1,1],forms:[1,0,1,1,0,1,0,1]},
 m:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 log:[['Dec 8','g','Moved budget from replacement to repair ads','Fewer people look for a full roof in winter.'],['Dec 3','c','Changed the ad to lead with leak repair','It is what people ask about this time of year.'],['Nov 20','g','Cut the weekly budget by $15','Searches are down for the season.']]},
{id:'maple',name:'Maple Heating and Air',trade:'HVAC',
 g:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 c:{spend:[295,300,305,305,315,320,325,330],clicks:[38,40,39,42,47,50,52,54],calls:[3,3,4,3,5,4,6,6],forms:[1,1,1,1,1,2,1,2]},
 m:{spend:[205,205,210,210,215,220,225,225],clicks:[33,31,34,35,38,37,41,40],calls:[2,2,2,3,3,5,4,5],forms:[0,1,1,1,1,0,2,1]},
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
