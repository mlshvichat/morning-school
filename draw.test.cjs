const assert=require('node:assert/strict');
const {draw,unique,id}=require('./draw');
assert.deepEqual(unique(['Иван',' ВАНЯ ','Иван Петров','Петров Ваня','Анна',' Анна\u200b ']),['Иван','Иван Петров','Анна']);
assert.deepEqual(draw(['Иван','Ваня'],[],{},5),[]);
assert.deepEqual(draw(['Иван П.','Ваня С.'],[],{},4),[]);
assert.equal(draw(['Иван П.','Ваня С.'],[],{},5).length,2);
assert.deepEqual(draw(['Ваня','Вера'],[],{last:['Ваня','Вера']},5),['Вера','Ваня']);
for(const count of [2,3,4,5,6,9,12]){
  for(const first of ['Иван','Ваня П.','Петров Иван','Иванов']){
    const group=[first,...Array.from({length:count-1},(_,i)=>'Тест '+i)],history=[],state={};
    const pairs=new Set();
    for(let i=0;i<180;i++){
      const [client,seller]=draw(group,history,state,0);
      assert.notEqual(id(client),id(seller));
      if(first!=='Иванов')assert.notEqual(seller,first);
      if(count>2||first==='Иванов')assert.notEqual(client,state.last?.[0]);
      pairs.add([client,seller].sort().join('|'));
      history.unshift({client,seller});
      state.last=[client,seller];
      const next={last:state.last};
      for(let r=1;r<=5;r++){
        const pair=draw(group,history,next,r);
        assert.notEqual(id(pair[0]),id(pair[1]));
        if(first!=='Иванов'&&r<5)assert.notEqual(pair[1],first);
        if(count>2)assert.notEqual(pair[0],client);
        next.last=pair;
      }
    }
    assert.equal(pairs.size,count*(count-1)/2);
  }
}
console.log('30 240 draws passed');
