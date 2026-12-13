import {readFileSync} from 'node:fs'
const rows=readFileSync('REQUIREMENTS_TRACEABILITY.md','utf8').split('\n').filter(l=>/^\| [A-Z]+-\d{3} /.test(l))
const counts={},ids=new Set()
for(const row of rows){
 const [,id,,,src,test,st]=row.split('|').map(v=>v.trim())
 if(ids.has(id)||!['미구현','구현 중','구현 완료','검증 완료','오류 발생','외부 설정 필요','사용자 승인 필요'].includes(st))throw Error(id)
 if(st==='검증 완료'&&(!test||src==='미정'))throw Error('근거 확인 '+id)
 ids.add(id)
 counts[st]=(counts[st]||0)+1
}
const n=ids.size,v=counts['검증 완료']??0
console.log({n,counts,implemented:((v+(counts['구현 완료']??0))/n*100).toFixed(2)+'%',verified:(v/n*100).toFixed(2)+'%'})
