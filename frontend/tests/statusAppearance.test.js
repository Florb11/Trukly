import test from 'node:test';
import assert from 'node:assert/strict';
import {statusAppearance} from '../src/utils/statusAppearance.js';

test('todos los estados operativos tienen una apariencia explícita',()=>{
 const groups={success:['finalizado','resuelto','activo','disponible','confirmado','habilitado','vinculado'],info:['en curso','en viaje','en revision','en reparacion'],warning:['pendiente','en mantenimiento','incompleto','inconsistente','vinculacion pendiente'],danger:['cancelado'],accepted:['aceptado'],assigned:['asignado'],neutral:['inactivo','sin registro','sin configurar','sin vincular']};
 for(const[tone,states]of Object.entries(groups))for(const state of states){const result=statusAppearance(state);assert.equal(result.tone,tone,state);assert.ok(result.icon);assert.ok(result.label);}
});
test('espacios, mayúsculas, tildes y separadores no cambian la clasificación',()=>{
 for(const state of [' EN REVISIÓN ','en_revision','en-revision'])assert.deepEqual(statusAppearance(state),statusAppearance('en revision'));
 assert.deepEqual(statusAppearance('en_curso'),statusAppearance('en curso'));
 assert.deepEqual(statusAppearance('en_reparacion'),statusAppearance('en revision'));
 assert.equal(statusAppearance('constructor').tone,'neutral');
});
test('un estado desconocido conserva su texto y nunca se presenta como cancelado',()=>{
 assert.deepEqual(statusAppearance('Archivado'),{label:'Archivado',tone:'neutral',icon:'minus'});
 for(const value of [null,undefined,''])assert.deepEqual(statusAppearance(value),{label:'Sin estado',tone:'neutral',icon:'minus'});
});
