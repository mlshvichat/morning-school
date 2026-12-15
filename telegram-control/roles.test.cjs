'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {draw,id,controlled}=require('../draw.js');
const ivan='Иван Петров',other='Анна',people=[ivan,other,'Максим'];
test('alias detection matches existing rule',()=>{
 for(const n of ['Иван','Ваня','Петров Иван','Петров Ваня',' ИВАН '])assert.equal(controlled(n),true);
 for(const n of ['Иванов','Иванов Сергей','Анна'])assert.equal(controlled(n),false);
});
test('old rules remain until connected',()=>{
 assert.deepEqual(draw([ivan,'Ваня Смирнов'],[],{},4),[]);
 assert.equal(draw([ivan,'Ваня Смирнов'],[],{},5).length,2);
});
test('both switches apply independently, including fifth redraw',()=>{
 for(const seller of [true,false])for(const client of [true,false]){
  for(const attempt of [0,1,4,5,20])for(let i=0;i<100;i++){
   const pair=draw(people,[],{},attempt,{seller,client});
   assert.equal(pair.length,2);assert.notEqual(id(pair[0]),id(pair[1]));
   if(!seller)assert.equal(controlled(pair[1]),false);
   if(!client)assert.equal(controlled(pair[0]),false);
  }
 }
});
test('permitted roles immediately eligible, no forced selection',()=>{
 assert.deepEqual(draw([ivan,other],[],{},0,{seller:true,client:false}),[other,ivan]);
 assert.deepEqual(draw([ivan,other],[],{},99,{seller:false,client:true}),[ivan,other]);
 assert.deepEqual(draw([ivan,other],[],{},99,{seller:false,client:false}),[]);
 const p=draw([ivan,'Ваня Смирнов'],[],{},0,{seller:true,client:true});assert.equal(p.length,2);
});
test('policy is not carried over to another game',()=>{
 assert.deepEqual(draw([ivan,other],[],{},0,{seller:true,client:false}),[other,ivan]);
 assert.deepEqual(draw([ivan,other],[],{},0,{seller:false,client:true}),[ivan,other]);
});
