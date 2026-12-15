// Made-up sample data. This repo is public: never put a real client's numbers here.
var WEEKS=['Oct 25','Nov 1','Nov 8','Nov 15','Nov 22','Nov 29','Dec 6','Dec 13'];
var CLIENTS=[
{id:'northline',name:'Northline Electric',trade:'Electrician',
 g:{spend:[410,425,430,420,415,400,405,410],clicks:[58,60,57,61,60,59,62,63],calls:[3,4,3,4,5,4,6,5],forms:[1,1,2,1,1,2,2,2]},
 c:{spend:[60,60,60,60,60,60,60,60],clicks:[11,12,10,13,12,14,13,15],calls:[0,0,1,0,0,0,0,1],forms:[0,0,0,0,0,0,1,0]},
 log:[['Dec 9','g','Moved budget from general repair to panel upgrade ads','They brought in leads for less than any other ad.'],['Dec 2','c','Rewrote the ChatGPT ad to lead with same week visits','The first version got clicks but few calls.'],['Nov 24','g','Blocked searches for electrician jobs and classes','People looking for work were using up clicks.'],['Nov 17','g','Sent ads to the panel upgrade page, not the homepage','Visitors were leaving before they found the phone number.'],['Nov 3','g','Paused the ceiling fan ads','Two weeks of spend and no leads.']]},
{id:'cedar',name:'Cedar Auto Repair',trade:'Auto shop',
 g:{spend:[300,305,310,300,320,330,335,340],clicks:[70,72,69,71,66,61,58,56],calls:[6,5,6,6,4,4,3,3],forms:[2,2,1,2,1,1,1,1]},
 c:{spend:[40,40,40,40,40,40,40,40],clicks:[9,8,9,10,9,8,9,9],calls:[0,1,0,0,0,0,1,0],forms:[0,0,0,1,0,0,0,0]},
 log:[['Dec 10','g','Lowered bids on oil change searches','A new competitor pushed the price of those clicks up.'],['Dec 1','g','Added brake repair ads','Testing a service with less competition.'],['Nov 12','c','Kept the ChatGPT test at $40 a week','Small budget until it shows leads.']]},
{id:'harbor',name:'Harbor Plumbing',trade:'Plumber',
 g:{spend:[520,515,530,525,520,530,525,535],clicks:[64,63,66,65,67,69,68,71],calls:[7,6,7,8,8,7,9,9],forms:[1,2,1,1,2,2,1,2]},
 c:{spend:[0,0,0,0,50,50,50,50],clicks:[0,0,0,0,10,11,12,12],calls:[0,0,0,0,0,1,0,1],forms:[0,0,0,0,0,0,1,0]},
 log:[['Dec 4','g','Split water heater ads into their own group','They were sharing a budget with drain cleaning.'],['Nov 16','c','Started the ChatGPT test at $50 a week','Google leads were steady enough to try it.']]},
{id:'summit',name:'Summit Roofing',trade:'Roofer',
 g:{spend:[610,620,615,625,600,590,580,570],clicks:[49,50,48,51,44,40,38,36],calls:[4,4,5,4,3,3,2,2],forms:[2,1,2,2,1,1,1,1]},
 c:{spend:[70,70,70,70,70,70,70,70],clicks:[8,9,8,9,9,8,9,8],calls:[0,0,0,1,0,0,0,0],forms:[0,0,1,0,0,0,0,1]},
 log:[['Dec 8','g','Moved budget from replacement to repair ads','Fewer people search for a full roof in winter.'],['Nov 20','g','Cut the weekly budget by $25','Searches are down for the season.']]},
{id:'maple',name:'Maple Heating and Air',trade:'HVAC',
 g:{spend:[450,455,460,470,480,490,500,505],clicks:[60,62,61,64,70,74,77,79],calls:[5,5,6,6,8,8,10,10],forms:[1,1,1,2,2,2,2,3]},
 c:{spend:[50,50,50,50,50,50,50,50],clicks:[10,9,11,10,12,12,13,13],calls:[0,0,0,1,0,1,1,0],forms:[0,0,1,0,0,0,0,1]},
 log:[['Dec 3','g','Turned on furnace repair ads for evenings','Most no heat searches come after work.'],['Nov 18','g','Moved the AC budget to heating','The season changed.']]},
{id:'lakeside',name:'Lakeside Garage Doors',trade:'Garage doors',
 g:{spend:[280,280,285,280,285,280,285,285],clicks:[41,42,40,43,42,41,43,44],calls:[4,3,4,4,4,4,4,4],forms:[1,1,0,1,1,1,1,1]},
 c:{spend:[0,0,0,0,0,0,0,0],clicks:[0,0,0,0,0,0,0,0],calls:[0,0,0,0,0,0,0,0],forms:[0,0,0,0,0,0,0,0]},
 log:[['Dec 7','g','Added photos of finished doors to the ads','Testing whether photos earn more clicks.']]}
];
// Totals for weeks a up to (not including) b. ch is 'g', 'c' or 'all'.
function totals(cl,ch,a,b){
 var t={spend:0,clicks:0,calls:0,forms:0};
 (ch==='all'?['g','c']:[ch]).forEach(function(k){for(var i=a;i<b;i++)for(var m in t)t[m]+=cl[k][m][i];});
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
