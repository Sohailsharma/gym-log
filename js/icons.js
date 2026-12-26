/* Myocardium — exercise icon registry.
   Every icon: 32×32 viewBox, 2.2px round stroke, no fill unless noted.
   Abstract editorial glyphs: implement + body position, not anatomy. */
(function(){
const P=(d)=>`<path d="${d}"/>`, C=(x,y,r=2.4)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
const plate=(x,y,h=6)=>P(`M${x} ${y-h/2}v${h}`);
const bar=(x1,x2,y)=>P(`M${x1} ${y}H${x2}`)+plate(x1+2,y)+plate(x2-2,y);
const db=(x,y,w=6)=>P(`M${x-w/2} ${y}h${w}`)+P(`M${x-w/2} ${y-2}v4M${x+w/2} ${y-2}v4`);
const ICONS={
 'back-squat':   bar(4,28,9)+C(16,5)+P('M16 9l-1 8 6 1.5-2 7.5M15 17l-3.5 3 1 6'),
 'front-squat':  bar(7,25,10)+C(16,5.5)+P('M16 8.5v8.5l5 1.5-2 7.5M16 17l-4 3 1 6'),
 'incline-db-press': P('M5 26l13-12M15 26h12')+C(21,13,2.2)+P('M18 17l-6-2v-7M18 17l4 3')+db(12,6.5),
 'flat-db-press':P('M4 21h20M8 21v6M20 21v6')+C(24.5,18.5,2.2)+P('M22 19H11M14 19v-9M20 19v-9')+db(14,8.5,5)+db(20,8.5,5),
 'bench-press':  P('M4 21h20M8 21v6M20 21v6')+C(24.5,18.5,2.2)+P('M22 19H11M13 19v-8M20 19v-8')+bar(5,28,10),
 'machine-chest-press': P('M7 5v22M7 27h6')+C(12,9,2.2)+P('M12 12v8l5 2v5M12 14h10')+P('M22 9v10M25 11v6'),
 'chest-supported-row': P('M6 27l12-16M12 27h8')+C(21,9,2.2)+P('M18.5 12.5L13 19M15 16l3 6')+db(19,24,6),
 'seated-cable-row': P('M4 27h24M27 10v17')+C(10,10,2.2)+P('M10 13v9h6M10 16h9l8-2')+P('M16 22v5'),
 'lat-pulldown': P('M5 5h22M16 5v3M10 8l6 4 6-4')+C(16,15,2.2)+P('M16 18v6M11 24h10M13 24v4M19 24v4'),
 'pull-up':      P('M4 5h24M10 5l4 7M22 5l-4 7')+C(16,13,2.2)+P('M16 16v7l-3 4M16 23l3 4'),
 'rdl':          C(10,7,2.2)+P('M11 10l10 4M13 11l1 7-1 9M14 18l3 9M17 13l1 9')+bar(9,28,22),
 'deadlift':     C(13,6,2.2)+P('M13 9l3 8M14.5 13l1 7.5-3 6.5M15.5 20.5l3 6.5M16 12l-1 10')+bar(4,28,23),
 'hip-thrust':   P('M3 18h7v9')+C(8,14,2.2)+P('M10 16l10 0 2 9M20 16l4-1')+bar(11,27,13),
 'leg-curl':     P('M4 13h16v4H4zM20 15h4')+C(5,9.5,2.2)+P('M8 13l12 0M20 17l5 7')+C(26,25,2.4),
 'leg-extension':P('M8 4v15h10')+C(11,8,2.2)+P('M11 11v8h7l7-6')+C(26,12,2.4)+P('M8 19v8M18 19v8'),
 'leg-press':    P('M4 27L16 15')+P('M22 6l6 6-6 6-6-6z')+C(8,18,2.2)+P('M10 21l6-1 4-6'),
 'db-lateral-raise': C(16,6)+P('M16 9v10l-3 8M16 19l3 8M16 11l-9 3M16 11l9 3')+db(6,14,0)+P('M5 12v4M27 12v4'),
 'cable-lateral-raise': P('M4 4v24M4 26l11-14')+C(19,6,2.2)+P('M19 9v10l-3 8M19 19l3 8M19 11l-4 1')+P('M26 10v4'),
 'seated-db-press': P('M9 6v12h10M9 18v9M19 18v9')+C(16,9,2.2)+P('M16 12v6M16 13l-5-2V5M16 13l5-2V5')+P('M8.5 5h5M18.5 5h5'),
 'overhead-press':C(16,9,2.2)+P('M16 12v8l-3 7M16 20l3 7M16 13l-5-3V5M16 13l5-3V5')+bar(4,28,5),
 'rear-delt-fly':P('M6 22h20')+C(9,15,2.2)+P('M11 17l10 1M15 17.5l-3 7M15 17.5l3 7M14 18l-4 6M14 18l6-9')+db(21,8,4),
 'triceps-pressdown': P('M16 3v8M12 11h8')+C(10,9,2.2)+P('M10 12v8l-2 7M10 20l3 7M10 14l3 4 5-7')+P('M24 22v6'),
 'overhead-triceps': P('M28 26L18 6')+C(10,10,2.2)+P('M10 13v7l-3 7M10 20l3 7M10 14l3-6 5-2'),
 'curl':         C(14,6)+P('M14 9v10l-3 8M14 19l3 8M14 11l2 6 6-3')+db(23,13,4),
 'incline-db-curl': P('M5 27l12-13M14 27h10')+C(19,12,2.2)+P('M17 15l-3 4 3 5M16 17l7 4')+db(24,24,4),
 'hammer-curl':  C(14,6)+P('M14 9v10l-3 8M14 19l3 8M14 11l2 6 5-4')+P('M21 8v8M19 8h4M19 16h4'),
 'standing-calf':P('M6 27h20')+C(16,5)+P('M16 8v11l-2 3v3M16 19l2 3v3')+P('M12 25h8')+P('M24 22v-4M8 22v-4'),
 'seated-calf':  P('M4 16h11v11')+C(8,9,2.2)+P('M9 12v4h9l2 6v4M14 13h8')+P('M18 26h6'),
 'cable-crunch': P('M16 3v6')+C(16,12,2.2)+P('M14 14l-6 4 2 7h8M14 14l4 1M10 25v2M18 25v2'),
 'hanging-leg-raise': P('M4 4h24')+P('M13 4v4M19 4v4')+C(16,10,2.2)+P('M16 13v7h8M16 20l8 0'),
 'plank':        P('M3 26h26')+C(25,17,2.2)+P('M22 18L6 23M21 18v8M6 23v3'),
 'lunge':        C(14,5)+P('M14 8v9l6 2v7M14 17l-6 4v5')+db(9,15,0)+P('M8 13v4'),
 'generic':      P('M9 9v14M23 9v14M5 12v8M27 12v8M9 16h14'),
};
/* muscle groups: colour token + label */
const GROUPS={
 quads:{label:'Quads & glutes'}, chest:{label:'Chest'}, back:{label:'Back & lats'}, shoulders:{label:'Shoulders'},
 arms:{label:'Arms'}, hams:{label:'Hamstrings'}, core:{label:'Calves & core'}
};
window.FORM_ICONS={ICONS,GROUPS,
 svg:(key)=>`<svg viewBox="0 0 32 32" aria-hidden="true">${ICONS[key]||ICONS.generic}</svg>`};
})();
