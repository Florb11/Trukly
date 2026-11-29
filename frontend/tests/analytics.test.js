import test from 'node:test';
import assert from 'node:assert/strict';
import {distributionSegments,activityDate} from '../src/utils/analytics.js';
test('la distribución mantiene todos los estados y suma el total exacto',()=>{
 const input=[{label:'Finalizados',value:14},{label:'Cancelados',value:7},{label:'Aceptados',value:3}];
 const result=distributionSegments(input);
 assert.equal(result.total,24);assert.equal(result.items[2].offset,21/24);assert.equal(result.items.reduce((s,i)=>s+i.share,0),1);
 assert.equal(input[0].share,undefined);
});
test('sin actividad no hay sectores inventados ni porcentajes inválidos',()=>{
 for(const rows of [[],[{value:0}],[{value:null},{value:undefined},{value:-4},{value:Infinity},{value:'texto'}]]){
 const result=distributionSegments(rows);assert.equal(result.total,0);assert.ok(result.items.every(i=>i.share===0&&i.offset===0));
 }
});
test('las fechas se presentan sin desplazar la hora operativa recibida',()=>{
 assert.equal(activityDate('2026-11-29T08:30:00'),'29/11/2026 · 08:30');
 assert.equal(activityDate('2026-11-29'),'29/11/2026');assert.equal(activityDate(null),'Sin fecha');
 assert.equal(activityDate('Pendiente de salida'),'Pendiente de salida');
});
